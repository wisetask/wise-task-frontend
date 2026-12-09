import { AstEvaluationError, XmlParsingError } from "../model/errors";
import { AstEvaluator } from "../model/evaluator";
import type { AstNode, SetNode, TaskAst, VerifierMode } from "../model/types";

interface XmlParsingContext {
  params: Map<string, number>;
  evalExpr(exprStr: string | null): number;
  convertSet(element: Element): SetNode;
  convertFunction(element: Element): AstNode;
}

type SetParser = (element: Element, ctx: XmlParsingContext) => SetNode;
type FunctionParser = (element: Element, ctx: XmlParsingContext) => AstNode;

export function decodeLegacyXml(buffer: ArrayBuffer): string {
  const headProbe = new TextDecoder("ascii").decode(buffer.slice(0, 200));
  const encodingMatch = headProbe.match(/encoding=["']([^"']+)["']/i);
  const declared = encodingMatch?.[1]?.toLowerCase() ?? "utf-8";

  if (declared === "windows-1251" || declared === "cp1251") {
    return new TextDecoder("windows-1251").decode(buffer);
  }

  const utf8Text = new TextDecoder("utf-8").decode(buffer);
  if (utf8Text.includes("\uFFFD")) {
    return new TextDecoder("windows-1251").decode(buffer);
  }
  return utf8Text;
}

export function cleanLegacyDescription(rawDesc: string): { desc: string; images: string[] } {
  const lines = rawDesc.split(/\r?\n/);
  const textLines: string[] = [];
  const images: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^[\w.-]+\.(png|jpe?g|gif|svg)$/i.test(trimmed)) {
      if (trimmed.toLowerCase() !== "space.png") {
        images.push(trimmed);
      }
    } else {
      textLines.push(trimmed);
    }
  }

  return {
    desc: textLines.join("\n"),
    images,
  };
}

function parseMathToAst(
  rawExpr: string,
  params: Map<string, number>,
  zeroIndexed = false,
): AstNode {
  if (!rawExpr) return { type: "Const", value: 0 };

  const exprStr = rawExpr
    .replace(/\$\{([^}]+)\}/g, (_, name) => {
      const key = name.trim();
      return params.has(key) ? String(params.get(key)) : key;
    })
    .trim();

  const tokens: string[] = [];
  const tokenRegex = /\d+|[a-zA-Z_]\w*|[-+*/()]/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(exprStr)) !== null) {
    tokens.push(match[0]);
  }

  let cursor = 0;

  function parseExpression(): AstNode {
    let left = parseTerm();
    while (cursor < tokens.length && (tokens[cursor] === "+" || tokens[cursor] === "-")) {
      const op = tokens[cursor++];
      const right = parseTerm();
      left = op === "+" ? simplifyAdd(left, right) : simplifySub(left, right);
    }
    return left;
  }

  function parseTerm(): AstNode {
    let left = parseFactor();
    while (cursor < tokens.length && (tokens[cursor] === "*" || tokens[cursor] === "/")) {
      const op = tokens[cursor++];
      const right = parseFactor();
      left = op === "*" ? { type: "Mul", left, right } : { type: "Div", left, right };
    }
    return left;
  }

  function parseFactor(): AstNode {
    const token = tokens[cursor++];
    if (!token) return { type: "Const", value: 0 };

    if (token === "-") {
      const operand = parseFactor();
      if (operand.type === "Const" && typeof operand.value === "number") {
        return { type: "Const", value: -operand.value };
      }
      return { type: "Negate", value: operand };
    }

    if (token === "(") {
      const node = parseExpression();
      if (tokens[cursor] === ")") cursor++;
      return node;
    }

    if (/^\d+$/.test(token)) {
      return { type: "Const", value: parseInt(token, 10) };
    }

    return { type: "Var", name: token };
  }

  function simplifyAdd(l: AstNode, r: AstNode): AstNode {
    if (l.type === "Const" && r.type === "Const") {
      return { type: "Const", value: Number(l.value) + Number(r.value) };
    }
    if (l.type === "Const" && l.value === 0) return r;
    if (r.type === "Const" && r.value === 0) return l;
    return { type: "Add", left: l, right: r };
  }

  function simplifySub(l: AstNode, r: AstNode): AstNode {
    if (l.type === "Const" && r.type === "Const") {
      return { type: "Const", value: Number(l.value) - Number(r.value) };
    }
    if (r.type === "Const" && r.value === 0) return l;
    if (l.type === "Add" && l.right.type === "Const" && r.type === "Const") {
      const diff = Number(l.right.value) - Number(r.value);
      if (diff === 0) return l.left;
      return diff > 0
        ? { type: "Add", left: l.left, right: { type: "Const", value: diff } }
        : { type: "Sub", left: l.left, right: { type: "Const", value: -diff } };
    }
    return { type: "Sub", left: l, right: r };
  }

  const parsedAst = parseExpression();
  return zeroIndexed ? simplifySub(parsedAst, { type: "Const", value: 1 }) : parsedAst;
}

function parseConstElement(el: Element): unknown {
  const children = Array.from(el.children).filter((c) => c.tagName === "constElement");
  if (children.length > 0) {
    return children.map((c) => parseConstElement(c));
  }
  const val = parseInt(el.textContent?.trim() || "0", 10);
  return Number.isNaN(val) ? 0 : val;
}

function cloneValue<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

const parseEnumerationSet: SetParser = (el, ctx) => {
  const constElements = Array.from(el.children).filter((c) => c.tagName === "constElement");
  const values: unknown[] = [];

  for (const child of constElements) {
    const parsed = parseConstElement(child);
    // В оригинальном EnumerationSet.java атрибут называется "dublicate" (поддерживаем оба варианта)
    const repeatRaw = child.getAttribute("dublicate") ?? child.getAttribute("duplicate");
    const repeatCount = repeatRaw !== null ? Math.max(1, ctx.evalExpr(repeatRaw)) : 1;
    for (let i = 0; i < repeatCount; i++) {
      values.push(cloneValue(parsed));
    }
  }

  return {
    type: "EnumerationList",
    values,
  };
};

const parsePermutationSet: SetParser = (el, ctx) => {
  const child = el.firstElementChild;
  if (!child) throw new XmlParsingError("PermutationSet / LayoutSet missing base set");
  const lengthAttr = el.getAttribute("length");
  return {
    type: "PermutationSet",
    ...(lengthAttr !== null ? { length: ctx.evalExpr(lengthAttr) } : {}),
    element: ctx.convertSet(child),
  };
};

const SET_PARSERS: Record<string, SetParser> = {
  NumericSet: (el, ctx) => ({
    type: "NumericSet",
    start: ctx.evalExpr(el.getAttribute("first")),
    end: ctx.evalExpr(el.getAttribute("last")),
  }),

  DecartSet: (el, ctx) => {
    const directSets = Array.from(el.children).filter((c) => c.tagName === "set");

    if (el.hasAttribute("length") && directSets.length === 1) {
      const length = ctx.evalExpr(el.getAttribute("length"));
      return {
        type: "DecartSet",
        dimensions: Array.from({ length }, () => ctx.convertSet(directSets[0])),
      };
    }

    const dimensions: SetNode[] = [];
    for (const child of Array.from(el.children)) {
      if (child.tagName === "set") {
        dimensions.push(ctx.convertSet(child));
      } else if (child.tagName === "for") {
        const first = ctx.evalExpr(child.getAttribute("first"));
        const last = ctx.evalExpr(child.getAttribute("last"));
        const incAttr = child.getAttribute("inc");
        const inc = incAttr !== null ? ctx.evalExpr(incAttr) || 1 : 1;
        const innerSet = child.querySelector(":scope > set");
        if (!innerSet) {
          throw new XmlParsingError("Внутри <for> в DecartSet отсутствует тег <set>");
        }
        for (let i = first; inc > 0 ? i <= last : i >= last; i += inc) {
          dimensions.push(ctx.convertSet(innerSet));
        }
      }
    }

    return {
      type: "DecartSet",
      dimensions,
    };
  },

  CombinationSet: (el, ctx) => {
    const child = el.firstElementChild;
    if (!child) throw new XmlParsingError("CombinationSet missing base set");
    return {
      type: "CombinationSet",
      length: ctx.evalExpr(el.getAttribute("length")),
      element: ctx.convertSet(child),
    };
  },

  PermutationSet: parsePermutationSet,
  LayoutSet: parsePermutationSet,

  PermutationWithRepetitionSet: (el, ctx) => {
    const child = el.firstElementChild;
    if (!child) throw new XmlParsingError("PermutationWithRepetitionSet missing base set");
    return {
      type: "PermutationWithRepetitionSet",
      element: ctx.convertSet(child),
    };
  },

  DistinctSet: (el, ctx) => {
    const sets = Array.from(el.children).filter((c) => c.tagName === "set");
    if (sets.length === 0 || sets.length > 2) {
      throw new XmlParsingError("DistinctSet должен содержать 1 или 2 вложенных тега <set>");
    }
    const baseSet = ctx.convertSet(sets[0]);
    if (sets.length === 1) {
      return {
        type: "DistinctSet",
        element: baseSet,
      };
    }
    const substNode = sets[1];
    if (substNode.getAttribute("type") !== "SubstitutionSet") {
      throw new XmlParsingError(
        "Второе множество в DistinctSet должно иметь type='SubstitutionSet'",
      );
    }
    const basisEls = Array.from(substNode.children).filter((c) => c.tagName === "constElement");
    const substitutions = basisEls.map((c) => {
      const raw = parseConstElement(c);
      return Array.isArray(raw) ? raw.map(Number) : [Number(raw)];
    });
    return {
      type: "DistinctSet",
      element: baseSet,
      substitutions,
    };
  },

  EnumerationSet: parseEnumerationSet,
  Enumerateset: parseEnumerationSet,
  enumerationSet: parseEnumerationSet,
};

const FUNCTION_TYPE_PARSERS: Record<string, FunctionParser> = {
  Projection: (el, ctx) => {
    const child = el.firstElementChild;
    if (!child) throw new XmlParsingError("Projection node missing child element");
    return {
      type: "GetItem",
      target: ctx.convertFunction(child),
      index: parseMathToAst(el.getAttribute("axis") || "1", ctx.params, true),
    };
  },

  Count: (el, ctx) => {
    const child = el.firstElementChild;
    const axisAttr = el.getAttribute("axis");
    let axis: number | undefined;
    if (axisAttr !== null) {
      const parsedAxis = parseMathToAst(axisAttr, ctx.params, true);
      if (parsedAxis.type === "Const" && typeof parsedAxis.value === "number") {
        axis = Math.max(0, parsedAxis.value);
      } else {
        axis = Math.max(0, ctx.evalExpr(axisAttr) - 1);
      }
    }
    return {
      type: "ValueFrequencies",
      target: child ? ctx.convertFunction(child) : { type: "Var", name: "item" },
      ...(axis !== undefined ? { axis } : {}),
    };
  },

  Add: (el, ctx) => {
    const children = Array.from(el.children).map((c) => ctx.convertFunction(c));
    if (children.length === 0) {
      return { type: "Const", value: 0 };
    }
    if (children.length === 1) {
      if (children[0].type === "Every") {
        const { var: varName, range, body } = children[0];
        return { type: "Count", var: varName, range, body };
      }
      return children[0];
    }
    if (children.length === 2) {
      return { type: "Add", left: children[0], right: children[1] };
    }
    return {
      type: "Add",
      left: children[0],
      right: children[1],
      args: children,
    };
  },

  Sub: (el, ctx) => {
    const children = Array.from(el.children).map((c) => ctx.convertFunction(c));
    if (children.length === 0) {
      return { type: "Const", value: 0 };
    }
    if (children.length === 1) {
      return { type: "Negate", value: children[0] };
    }
    let acc: AstNode = { type: "Sub", left: children[0], right: children[1] };
    for (let i = 2; i < children.length; i++) {
      acc = { type: "Sub", left: acc, right: children[i] };
    }
    return acc;
  },

  Abs: (el, ctx) => {
    const child = el.firstElementChild;
    if (!child) throw new XmlParsingError("Abs node missing child");
    return {
      type: "Abs",
      value: ctx.convertFunction(child),
    };
  },

  Even: (el, ctx) => {
    const child = el.firstElementChild;
    return child ? { type: "Even", target: ctx.convertFunction(child) } : { type: "Even" };
  },

  Odd: (el, ctx) => {
    const child = el.firstElementChild;
    return child ? { type: "Odd", target: ctx.convertFunction(child) } : { type: "Odd" };
  },

  Like: (el, ctx) => {
    const children = Array.from(el.children).map((c) => ctx.convertFunction(c));
    if (children.length < 2) throw new XmlParsingError("Like требует два аргумента");
    return { type: "Like", left: children[0], right: children[1] };
  },

  ToDigit: (el, ctx) => {
    const child = el.firstElementChild;
    return {
      type: "ToDigit",
      target: child ? ctx.convertFunction(child) : { type: "Var", name: "item" },
    };
  },

  And: (el, ctx) => {
    const children = Array.from(el.children)
      .map((c) => ctx.convertFunction(c))
      .filter((c) => !(c.type === "Const" && c.value === 1));
    return children.length === 1 ? children[0] : { type: "And", conditions: children };
  },

  Or: (el, ctx) => ({
    type: "Or",
    conditions: Array.from(el.children).map((c) => ctx.convertFunction(c)),
  }),

  Not: (el, ctx) => {
    const child = el.firstElementChild;
    if (!child) throw new XmlParsingError("Not node missing child");
    return {
      type: "Not",
      condition: ctx.convertFunction(child),
    };
  },
};

type BinaryAstType =
  | "Mul"
  | "Div"
  | "Mod"
  | "Equals"
  | "NotEquals"
  | "Greater"
  | "GreaterOrEqual"
  | "Less"
  | "LessOrEqual";

const binaryTypeMap: Record<string, BinaryAstType> = {
  Mul: "Mul",
  Div: "Div",
  Mod: "Mod",
  Equals: "Equals",
  NotEquals: "NotEquals",
  Greater: "Greater",
  GreaterOrEqual: "GreaterOrEqual",
  Less: "Less",
  Smaller: "Less",
  LessOrEqual: "LessOrEqual",
  SmallerOrEqual: "LessOrEqual",
};

Object.entries(binaryTypeMap).forEach(([xmlType, astType]) => {
  FUNCTION_TYPE_PARSERS[xmlType] = (el, ctx) => {
    const children = Array.from(el.children).map((c) => ctx.convertFunction(c));
    return { type: astType, left: children[0], right: children[1] };
  };
});

const TAG_PARSERS: Record<string, FunctionParser> = {
  constElement: (el) => {
    const children = Array.from(el.children).filter((c) => c.tagName === "constElement");
    if (children.length > 0) {
      return {
        type: "Tuple",
        elements: children.map((c) => parseInt(c.textContent?.trim() || "0", 10)),
      } as unknown as AstNode;
    }
    const val = parseInt(el.textContent?.trim() || "0", 10);
    return { type: "Const", value: Number.isNaN(val) ? 0 : val };
  },

  "current-set-element": () => ({
    type: "Var",
    name: "item",
  }),

  for: (el, ctx) => {
    const bodyNode = el.firstElementChild;
    if (!bodyNode) throw new XmlParsingError('Empty "for" loop body');
    const incAttr = el.getAttribute("inc");
    const step = incAttr !== null ? ctx.evalExpr(incAttr) : undefined;
    return {
      type: "Every",
      var: el.getAttribute("name") || "i",
      range: {
        start: ctx.evalExpr(el.getAttribute("first")),
        end: ctx.evalExpr(el.getAttribute("last")),
        ...(step !== undefined && step !== 1 ? { step } : {}),
      },
      body: ctx.convertFunction(bodyNode),
    };
  },

  function: (el, ctx) => {
    const fType = el.getAttribute("type");
    if (!fType || !FUNCTION_TYPE_PARSERS[fType]) {
      throw new XmlParsingError(`Unsupported function type: '${fType}'`);
    }
    return FUNCTION_TYPE_PARSERS[fType](el, ctx);
  },
};

function mapJavaVerifierTypeToMode(rawType: string | null): VerifierMode {
  switch (rawType) {
    case "ListVerifier":
      return "list";
    case "IndexVerifier":
      return "index";
    case "AnswerVerifier":
      return "answer";
    case "SimpleVerifier":
    case "CountVerifier":
    default:
      return "count";
  }
}

export class XmlTaskConverter implements XmlParsingContext {
  private doc: Document;
  private evaluator = new AstEvaluator();
  public params = new Map<string, number>();

  constructor(xmlContent: string) {
    const parser = new DOMParser();
    this.doc = parser.parseFromString(xmlContent, "text/xml");

    if (this.doc.querySelector("parsererror")) {
      throw new XmlParsingError("Некорректный формат XML");
    }
    this.parseParams();
  }

  private parseParams(): void {
    const paramNodes = this.doc.querySelectorAll("description-params param, verifier-params param");
    paramNodes.forEach((param) => {
      const name = param.getAttribute("name");
      const valText = param.querySelector("value")?.textContent?.trim();
      if (name && valText !== undefined) {
        const parsed = parseInt(valText, 10);
        if (!Number.isNaN(parsed)) {
          this.params.set(name, parsed);
        }
      }
    });
  }

  public evalExpr(exprStr: string | null): number {
    if (!exprStr) return 0;
    try {
      const ast = parseMathToAst(exprStr, this.params, false);
      const res = Number(this.evaluator.evaluate(ast, {}));
      if (Number.isNaN(res)) {
        throw new XmlParsingError(`Не удалось вычислить выражение: ${exprStr}`);
      }
      return res;
    } catch (e) {
      if (e instanceof XmlParsingError || e instanceof AstEvaluationError) {
        throw new XmlParsingError(`Ошибка вычисления '${exprStr}': ${e.message}`);
      }
      throw e;
    }
  }

  public convert(): TaskAst {
    const root = this.doc.documentElement;
    const title = root.getAttribute("title") || "Без названия";
    let rawDesc = root.querySelector("description")?.textContent ?? "";

    this.params.forEach((value, key) => {
      rawDesc = rawDesc.replace(new RegExp(`\\$\\{${key}\\}`, "g"), String(value));
    });

    const { desc, images } = cleanLegacyDescription(rawDesc);

    const sourceSetXml = root.querySelector("mathDescription > sourceSet > set");
    const verifierEl = root.querySelector("mathDescription > verifier");
    const verifierXml = verifierEl?.querySelector(":scope > function");

    if (!verifierXml) {
      throw new XmlParsingError("В XML отсутствует обязательный тег verifier/function");
    }

    const mode = mapJavaVerifierTypeToMode(verifierEl?.getAttribute("type") ?? null);
    if (mode !== "answer" && !sourceSetXml) {
      throw new XmlParsingError("В XML отсутствует обязательный тег sourceSet/set");
    }

    const normalizeRaw = verifierEl?.getAttribute("normalize");
    const indexingEl = verifierEl?.querySelector(":scope > indexingElement > constElement");

    const paramsObj: Record<string, number> = {};
    this.params.forEach((v, k) => {
      paramsObj[k] = v;
    });

    const hasVerifierOptions = mode !== "count" || normalizeRaw !== null || indexingEl !== null;

    return {
      id: crypto.randomUUID(),
      metadata: {
        name: title,
        desc,
        ...(images.length > 0 ? { images } : {}),
      },
      systemInfo: { isAutoConverted: true, sourceFormat: "legacy-xml" },
      ...(Object.keys(paramsObj).length > 0 ? { params: paramsObj } : {}),
      ...(hasVerifierOptions
        ? {
            verifierOptions: {
              ...(mode !== "count" ? { mode } : {}),
              ...(normalizeRaw !== null ? { normalize: normalizeRaw } : {}),
              ...(indexingEl ? { indexingElement: parseConstElement(indexingEl) } : {}),
            },
          }
        : {}),
      sourceSet: sourceSetXml
        ? this.convertSet(sourceSetXml)
        : { type: "NumericSet", start: 0, end: 0 },
      verifier: this.convertFunction(verifierXml),
    };
  }

  public convertSet(element: Element): SetNode {
    const setType = element.getAttribute("type");
    if (!setType || !SET_PARSERS[setType]) {
      throw new XmlParsingError(`Неподдерживаемый тип множества XML: '${setType}'`);
    }
    return SET_PARSERS[setType](element, this);
  }

  public convertFunction(element: Element): AstNode {
    const tag = element.tagName;
    if (!TAG_PARSERS[tag]) {
      throw new XmlParsingError(`Неподдерживаемый XML-тег: '${tag}'`);
    }
    return TAG_PARSERS[tag](element, this);
  }
}

// ========================
// Обратный конвертер: TaskAst (JSON) -> Legacy XML
// ========================

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function serializeConstElements(values: unknown[], indent: string): string {
  return values
    .map((v) =>
      Array.isArray(v)
        ? `${indent}<constElement>${v.map((x) => `<constElement>${x}</constElement>`).join("")}</constElement>`
        : `${indent}<constElement>${v}</constElement>`,
    )
    .join("\n");
}

function serializeSetToXml(set: SetNode, indent = "      "): string {
  switch (set.type) {
    case "NumericSet":
      return `${indent}<set type="NumericSet" first="${set.start}" last="${set.end}"/>`;
    case "DecartSet": {
      const inner = set.dimensions.map((d) => serializeSetToXml(d, indent + "  ")).join("\n");
      return `${indent}<set type="DecartSet">\n${inner}\n${indent}</set>`;
    }
    case "CombinationSet": {
      const inner = serializeSetToXml(set.element, indent + "  ");
      return `${indent}<set type="CombinationSet" length="${set.length}">\n${inner}\n${indent}</set>`;
    }
    case "PermutationSet": {
      const lenAttr = set.length !== undefined ? ` length="${set.length}"` : "";
      const inner = serializeSetToXml(set.element, indent + "  ");
      return `${indent}<set type="PermutationSet"${lenAttr}>\n${inner}\n${indent}</set>`;
    }
    case "PermutationWithRepetitionSet": {
      const inner = serializeSetToXml(set.element, indent + "  ");
      return `${indent}<set type="PermutationWithRepetitionSet">\n${inner}\n${indent}</set>`;
    }
    case "DistinctSet": {
      const inner = serializeSetToXml(set.element, indent + "  ");
      if (!set.substitutions || set.substitutions.length === 0) {
        return `${indent}<set type="DistinctSet">\n${inner}\n${indent}</set>`;
      }
      const dim = set.substitutions[0]?.length ?? 0;
      const basis = serializeConstElements(set.substitutions, indent + "    ");
      return [
        `${indent}<set type="DistinctSet">`,
        inner,
        `${indent}  <set type="SubstitutionSet" dim="${dim}">`,
        basis,
        `${indent}  </set>`,
        `${indent}</set>`,
      ].join("\n");
    }
    case "EnumerationList": {
      const items = serializeConstElements(set.values, indent + "  ");
      return `${indent}<set type="EnumerationSet">\n${items}\n${indent}</set>`;
    }
    case "UnionSet":
    case "SubSet":
      throw new XmlParsingError(
        `Множество '${set.type}' не имеет прямого аналога в схеме Legacy XML (используйте JSON-формат)`,
      );
  }
}

function astExprToXmlFormula(node: AstNode): string {
  switch (node.type) {
    case "Const":
      return String(node.value);
    case "Var":
      return `\${${node.name}}`;
    case "Negate":
      return `-(${astExprToXmlFormula(node.value)})`;
    case "Add": {
      const terms = node.args ?? [node.left, node.right];
      return terms.map(astExprToXmlFormula).join(" + ");
    }
    case "Sub":
      return `${astExprToXmlFormula(node.left)} - (${astExprToXmlFormula(node.right)})`;
    case "Mul":
      return `(${astExprToXmlFormula(node.left)}) * (${astExprToXmlFormula(node.right)})`;
    case "Div":
      return `(${astExprToXmlFormula(node.left)}) / (${astExprToXmlFormula(node.right)})`;
    default:
      throw new XmlParsingError(
        `Выражение типа '${node.type}' нельзя сериализовать в строковый атрибут axis Legacy XML`,
      );
  }
}

function formatIndexToAxis(index: AstNode | number): string {
  if (typeof index === "number") return String(index + 1);
  if (index.type === "Const") return String(Number(index.value) + 1);
  if (
    index.type === "Sub" &&
    index.left.type === "Var" &&
    index.right.type === "Const" &&
    index.right.value === 1
  ) {
    return `\${${index.left.name}}`;
  }
  if (index.type === "Sub" && index.right.type === "Const" && index.right.value === 1) {
    return astExprToXmlFormula(index.left);
  }
  if (index.type === "Var") return `\${${index.name}} + 1`;
  return `${astExprToXmlFormula(index)} + 1`;
}

function serializeAstToXml(node: AstNode, indent = "      "): string {
  switch (node.type) {
    case "Const":
      return `${indent}<constElement>${node.value}</constElement>`;
    case "Var":
      return node.name === "item"
        ? `${indent}<current-set-element/>`
        : `${indent}<constElement>\${${node.name}}</constElement>`;
    case "GetItem": {
      const targetNode: AstNode =
        typeof node.target === "string" ? { type: "Var", name: node.target } : node.target;
      const axis = formatIndexToAxis(node.index);
      const inner = serializeAstToXml(targetNode, indent + "  ");
      return `${indent}<function type="Projection" axis="${escapeXml(axis)}">\n${inner}\n${indent}</function>`;
    }
    case "ValueFrequencies": {
      const targetNode: AstNode =
        typeof node.target === "string" ? { type: "Var", name: node.target } : node.target;
      const axisAttr = node.axis !== undefined ? ` axis="${node.axis + 1}"` : "";
      const inner = serializeAstToXml(targetNode, indent + "  ");
      return `${indent}<function type="Count"${axisAttr}>\n${inner}\n${indent}</function>`;
    }
    case "Negate": {
      const inner = serializeAstToXml(node.value, indent + "  ");
      return `${indent}<function type="Sub">\n${inner}\n${indent}</function>`;
    }
    case "Abs": {
      const inner = serializeAstToXml(node.value, indent + "  ");
      return `${indent}<function type="Abs">\n${inner}\n${indent}</function>`;
    }
    case "Even":
    case "Odd": {
      if (
        !node.target ||
        (typeof node.target === "object" &&
          node.target.type === "Var" &&
          node.target.name === "item")
      ) {
        return `${indent}<function type="${node.type}"/>`;
      }
      const targetNode: AstNode =
        typeof node.target === "string" ? { type: "Var", name: node.target } : node.target;
      const inner = serializeAstToXml(targetNode, indent + "  ");
      return `${indent}<function type="${node.type}">\n${inner}\n${indent}</function>`;
    }
    case "ToDigit": {
      const targetNode: AstNode =
        typeof node.target === "string" ? { type: "Var", name: node.target } : node.target;
      const inner = serializeAstToXml(targetNode, indent + "  ");
      return `${indent}<function type="ToDigit">\n${inner}\n${indent}</function>`;
    }
    case "Not": {
      const inner = serializeAstToXml(node.condition, indent + "  ");
      return `${indent}<function type="Not">\n${inner}\n${indent}</function>`;
    }
    case "Count": {
      const innerBody = serializeAstToXml(node.body, indent + "    ");
      const incAttr =
        node.range.step !== undefined && node.range.step !== 1 ? ` inc="${node.range.step}"` : "";
      return `${indent}<function type="Add">\n${indent}  <for name="${escapeXml(node.var)}" first="${node.range.start}" last="${node.range.end}"${incAttr}>\n${innerBody}\n${indent}  </for>\n${indent}</function>`;
    }
    case "Every": {
      const innerBody = serializeAstToXml(node.body, indent + "  ");
      const incAttr =
        node.range.step !== undefined && node.range.step !== 1 ? ` inc="${node.range.step}"` : "";
      return `${indent}<for name="${escapeXml(node.var)}" first="${node.range.start}" last="${node.range.end}"${incAttr}>\n${innerBody}\n${indent}</for>`;
    }
    case "And":
    case "Or": {
      const children = (node.conditions ?? [])
        .map((c) => serializeAstToXml(c, indent + "  "))
        .join("\n");
      return `${indent}<function type="${node.type}">\n${children}\n${indent}</function>`;
    }
    case "Implies": {
      const leftNot: AstNode = { type: "Not", condition: node.left ?? { type: "Const", value: 1 } };
      const right = node.right ?? { type: "Const", value: 1 };
      return serializeAstToXml({ type: "Or", conditions: [leftNot, right] }, indent);
    }
    case "Add": {
      const list = node.args ?? [node.left, node.right];
      const children = list.map((c) => serializeAstToXml(c, indent + "  ")).join("\n");
      return `${indent}<function type="Add">\n${children}\n${indent}</function>`;
    }
    case "Sub":
    case "Mul":
    case "Div":
    case "Mod":
    case "Equals":
    case "NotEquals":
    case "Greater":
    case "Less":
    case "GreaterOrEqual":
    case "LessOrEqual":
    case "Like": {
      const left = serializeAstToXml(node.left, indent + "  ");
      const right = serializeAstToXml(node.right, indent + "  ");
      return `${indent}<function type="${node.type}">\n${left}\n${right}\n${indent}</function>`;
    }
    default:
      throw new XmlParsingError(`Сериализация узла '${node.type}' в XML не поддерживается`);
  }
}

function mapModeToJavaVerifierType(mode?: VerifierMode): string {
  switch (mode) {
    case "list":
      return "ListVerifier";
    case "index":
      return "IndexVerifier";
    case "answer":
      return "AnswerVerifier";
    case "count":
    default:
      return "SimpleVerifier";
  }
}

export function taskAstToXml(task: TaskAst): string {
  const title = escapeXml(task.metadata.name);
  const desc = escapeXml(task.metadata.desc);
  const sourceSetXml = serializeSetToXml(task.sourceSet, "      ");
  const verifierXml = serializeAstToXml(task.verifier, "      ");

  const vType = mapModeToJavaVerifierType(task.verifierOptions?.mode);
  const normAttr =
    task.verifierOptions?.normalize !== undefined
      ? ` normalize="${escapeXml(String(task.verifierOptions.normalize))}"`
      : "";

  const indexingXml =
    task.verifierOptions?.indexingElement !== undefined
      ? [
          `      <indexingElement>`,
          serializeConstElements([task.verifierOptions.indexingElement], "        "),
          `      </indexingElement>`,
        ].join("\n")
      : "";

  const lines = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<task title="${title}">`,
    `  <description>${desc}</description>`,
    `  <mathDescription>`,
    `    <sourceSet>`,
    sourceSetXml,
    `    </sourceSet>`,
    `    <verifier type="${vType}"${normAttr}>`,
    verifierXml,
  ];
  if (indexingXml) {
    lines.push(indexingXml);
  }
  lines.push(`    </verifier>`, `  </mathDescription>`, `</task>`);

  return lines.join("\n");
}
