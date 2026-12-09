import type { Diagnostic } from "@codemirror/lint";
import type { AstNode, SetNode } from "@/entities/combinatorics";

const VALID_SET_TYPES = new Set([
  "NumericSet",
  "DecartSet",
  "CombinationSet",
  "PermutationSet",
  "PermutationWithRepetitionSet",
  "DistinctSet",
  "UnionSet",
  "SubSet",
  "EnumerationList",
]);

const VALID_AST_TYPES = new Set([
  "Const",
  "Var",
  "GetItem",
  "GetPath",
  "ValueFrequencies",
  "Add",
  "Sub",
  "Mul",
  "Div",
  "Mod",
  "Negate",
  "Abs",
  "Even",
  "Odd",
  "Equals",
  "NotEquals",
  "Greater",
  "Less",
  "GreaterOrEqual",
  "LessOrEqual",
  "And",
  "Or",
  "Not",
  "Implies",
  "Every",
  "Exists",
  "Count",
  "Sum",
  "Min",
  "Max",
  "AllUnique",
  "Like",
  "ToDigit",
]);

interface JsonSpan {
  from: number;
  to: number;
  valueStart: number;
  valueEnd: number;
  children?: Map<string, JsonSpan>;
  elements?: JsonSpan[];
}

function indexJsonSpans(text: string): JsonSpan | null {
  let i = 0;
  const len = text.length;

  function skipWs() {
    while (i < len && /\s/.test(text[i])) i++;
  }

  function parseString(): { raw: string; from: number; to: number } | null {
    skipWs();
    if (text[i] !== '"') return null;
    const from = i++;
    let raw = "";
    while (i < len) {
      const ch = text[i++];
      if (ch === "\\") {
        raw += ch + (text[i++] ?? "");
      } else if (ch === '"') {
        return { raw, from, to: i };
      } else {
        raw += ch;
      }
    }
    return null;
  }

  function parseValue(): JsonSpan | null {
    skipWs();
    if (i >= len) return null;
    const ch = text[i];

    if (ch === "{") {
      const from = i++;
      const children = new Map<string, JsonSpan>();
      skipWs();
      if (text[i] === "}") {
        i++;
        return { from, to: i, valueStart: from, valueEnd: i, children };
      }
      while (i < len) {
        const key = parseString();
        if (!key) return null;
        skipWs();
        if (text[i] !== ":") return null;
        i++;
        const val = parseValue();
        if (!val) return null;
        children.set(key.raw, {
          from: key.from,
          to: val.to,
          valueStart: val.valueStart,
          valueEnd: val.valueEnd,
          children: val.children,
          elements: val.elements,
        });
        skipWs();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "}") {
          i++;
          break;
        }
        return null;
      }
      return { from, to: i, valueStart: from, valueEnd: i, children };
    }

    if (ch === "[") {
      const from = i++;
      const elements: JsonSpan[] = [];
      skipWs();
      if (text[i] === "]") {
        i++;
        return { from, to: i, valueStart: from, valueEnd: i, elements };
      }
      while (i < len) {
        const el = parseValue();
        if (!el) return null;
        elements.push(el);
        skipWs();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "]") {
          i++;
          break;
        }
        return null;
      }
      return { from, to: i, valueStart: from, valueEnd: i, elements };
    }

    if (ch === '"') {
      const str = parseString();
      if (!str) return null;
      return { from: str.from, to: str.to, valueStart: str.from, valueEnd: str.to };
    }

    const from = i;
    while (i < len && !/[\s,}\]]/.test(text[i])) i++;
    return { from, to: i, valueStart: from, valueEnd: i };
  }

  return parseValue();
}

function closestMatch(input: string, candidates: Iterable<string>): string | null {
  let best: string | null = null;
  let bestDist = 4;
  const a = input.toLowerCase();

  for (const cand of candidates) {
    const b = cand.toLowerCase();
    const dp = Array.from({ length: a.length + 1 }, (_, idx) => idx);
    for (let j = 1; j <= b.length; j++) {
      let prev = dp[0];
      dp[0] = j;
      for (let i = 1; i <= a.length; i++) {
        const temp = dp[i];
        dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
        prev = temp;
      }
    }
    if (dp[a.length] < bestDist) {
      bestDist = dp[a.length];
      best = cand;
    }
  }
  return best;
}

interface SetShape {
  isArray: boolean;
  fixedLength?: number;
  cardinality?: number;
}

function checkCommentField(
  rec: Record<string, unknown>,
  span: JsonSpan | undefined,
  from: number,
  to: number,
  diagnostics: Diagnostic[],
) {
  if ("comment" in rec && rec.comment !== undefined && typeof rec.comment !== "string") {
    const cSpan = span?.children?.get("comment");
    diagnostics.push({
      from: cSpan?.valueStart ?? from,
      to: cSpan?.valueEnd ?? to,
      severity: "warning",
      message: "Поле 'comment' должно быть строкой.",
    });
  }
}

function analyzeSetNode(
  node: unknown,
  span: JsonSpan | undefined,
  diagnostics: Diagnostic[],
): SetShape {
  const from = span?.valueStart ?? 0;
  const to = span?.valueEnd ?? 1;

  if (!node || typeof node !== "object") {
    diagnostics.push({
      from,
      to,
      severity: "error",
      message: "Узел множества должен быть JSON-объектом с полем type.",
    });
    return { isArray: false };
  }

  const rec = node as Record<string, unknown>;
  const typeSpan = span?.children?.get("type");
  const tFrom = typeSpan?.valueStart ?? from;
  const tTo = typeSpan?.valueEnd ?? to;

  if (typeof rec.type !== "string" || !VALID_SET_TYPES.has(rec.type)) {
    const hint = typeof rec.type === "string" ? closestMatch(rec.type, VALID_SET_TYPES) : null;
    diagnostics.push({
      from: tFrom,
      to: tTo,
      severity: "error",
      message: `Неизвестный тип множества '${String(rec.type)}'.${hint ? ` Возможно, имелось в виду '${hint}'?` : ""}`,
    });
    return { isArray: false };
  }

  checkCommentField(rec, span, from, to, diagnostics);

  const s = rec as unknown as SetNode;
  switch (s.type) {
    case "NumericSet": {
      if (typeof s.start !== "number" || typeof s.end !== "number") {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "NumericSet требует числовые поля start и end.",
        });
        return { isArray: false };
      }
      if (s.start > s.end) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: `Пустой отрезок: start (${s.start}) > end (${s.end}). Множество сгенерирует 0 элементов.`,
        });
        return { isArray: false, cardinality: 0 };
      }
      return { isArray: false, cardinality: s.end - s.start + 1 };
    }

    case "DecartSet": {
      if (!Array.isArray(s.dimensions) || s.dimensions.length === 0) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "DecartSet должен содержать непустой массив dimensions.",
        });
        return { isArray: true };
      }
      const dimsSpan = span?.children?.get("dimensions")?.elements;
      let card: number | undefined = 1;
      s.dimensions.forEach((dim, idx) => {
        const sub = analyzeSetNode(dim, dimsSpan?.[idx], diagnostics);
        if (card !== undefined && sub.cardinality !== undefined) {
          card *= sub.cardinality;
        } else {
          card = undefined;
        }
      });
      return { isArray: true, fixedLength: s.dimensions.length, cardinality: card };
    }

    case "CombinationSet": {
      const inner = analyzeSetNode(s.element, span?.children?.get("element"), diagnostics);
      if (typeof s.length !== "number" || s.length < 0) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "CombinationSet.length должен быть целым числом ≥ 0.",
        });
      } else if (inner.cardinality !== undefined && s.length > inner.cardinality) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: `Длина выборки k=${s.length} больше мощности исходного множества (${inner.cardinality}). Будет сгенерировано 0 сочетаний.`,
        });
      }
      return { isArray: true, fixedLength: s.length };
    }

    case "PermutationSet": {
      const inner = analyzeSetNode(s.element, span?.children?.get("element"), diagnostics);
      const len = s.length ?? inner.cardinality;
      if (s.length !== undefined && s.length < 0) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "PermutationSet.length должен быть целым числом ≥ 0.",
        });
      } else if (
        s.length !== undefined &&
        inner.cardinality !== undefined &&
        s.length > inner.cardinality
      ) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: `Длина размещения k=${s.length} превышает размер базового множества (${inner.cardinality}).`,
        });
      }
      return { isArray: true, fixedLength: len };
    }

    case "PermutationWithRepetitionSet": {
      const inner = analyzeSetNode(s.element, span?.children?.get("element"), diagnostics);
      return { isArray: true, fixedLength: inner.cardinality };
    }

    case "DistinctSet": {
      const inner = analyzeSetNode(s.element, span?.children?.get("element"), diagnostics);
      if (s.substitutions !== undefined) {
        const subSpan = span?.children?.get("substitutions");
        if (!Array.isArray(s.substitutions)) {
          diagnostics.push({
            from: subSpan?.valueStart ?? from,
            to: subSpan?.valueEnd ?? to,
            severity: "error",
            message:
              "DistinctSet.substitutions должен быть массивом 1-based подстановок (number[][]).",
          });
        } else if (inner.fixedLength !== undefined) {
          for (const perm of s.substitutions) {
            if (!Array.isArray(perm) || perm.length !== inner.fixedLength) {
              diagnostics.push({
                from: subSpan?.valueStart ?? from,
                to: subSpan?.valueEnd ?? to,
                severity: "warning",
                message: `Длина подстановки должна совпадать с длиной кортежа (${inner.fixedLength}).`,
              });
              break;
            }
          }
        }
      }
      return { isArray: true, fixedLength: inner.fixedLength };
    }

    case "SubSet": {
      const inner = analyzeSetNode(s.element, span?.children?.get("element"), diagnostics);
      const min = s.min_length ?? 0;
      const max = s.max_length ?? inner.cardinality;
      if (max !== undefined && min > max) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: `min_length (${min}) больше max_length (${max}). Подмножества не будут сгенерированы.`,
        });
      }
      return { isArray: true };
    }

    case "UnionSet": {
      if (!Array.isArray(s.sets) || s.sets.length === 0) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "UnionSet требует непустой массив sets.",
        });
        return { isArray: false };
      }
      const setsSpan = span?.children?.get("sets")?.elements;
      s.sets.forEach((sub, idx) => analyzeSetNode(sub, setsSpan?.[idx], diagnostics));
      return { isArray: false };
    }

    case "EnumerationList": {
      if (!Array.isArray(s.values)) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "EnumerationList.values должен быть массивом.",
        });
        return { isArray: false };
      }
      if (s.values.length === 0) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: "EnumerationList пуст (0 элементов).",
        });
      }
      const firstIsArr = Array.isArray(s.values[0]);
      return {
        isArray: firstIsArr,
        fixedLength: firstIsArr ? (s.values[0] as unknown[]).length : undefined,
        cardinality: s.values.length,
      };
    }
  }
}

function analyzeAstNode(
  node: unknown,
  span: JsonSpan | undefined,
  scopeVars: Set<string>,
  itemShape: SetShape,
  diagnostics: Diagnostic[],
): void {
  const from = span?.valueStart ?? 0;
  const to = span?.valueEnd ?? 1;

  if (!node || typeof node !== "object") {
    diagnostics.push({
      from,
      to,
      severity: "error",
      message: "Узел AST должен быть объектом с полем type.",
    });
    return;
  }

  const rec = node as Record<string, unknown>;
  const typeSpan = span?.children?.get("type");
  const tFrom = typeSpan?.valueStart ?? from;
  const tTo = typeSpan?.valueEnd ?? to;

  if (typeof rec.type !== "string" || !VALID_AST_TYPES.has(rec.type)) {
    const hint = typeof rec.type === "string" ? closestMatch(rec.type, VALID_AST_TYPES) : null;
    diagnostics.push({
      from: tFrom,
      to: tTo,
      severity: "error",
      message: `Неизвестный узел AST '${String(rec.type)}'.${hint ? ` Возможно, имелось в виду '${hint}'?` : ""}`,
    });
    return;
  }

  checkCommentField(rec, span, from, to, diagnostics);

  const a = rec as unknown as AstNode;
  switch (a.type) {
    case "Const":
      if (!("value" in rec)) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "Узел Const обязан содержать поле value.",
        });
      }
      break;

    case "Var": {
      const nameSpan = span?.children?.get("name");
      if (typeof a.name !== "string" || !a.name.trim()) {
        diagnostics.push({
          from: nameSpan?.valueStart ?? from,
          to: nameSpan?.valueEnd ?? to,
          severity: "error",
          message: "Узел Var должен содержать непустое имя переменной name.",
        });
      } else if (!scopeVars.has(a.name)) {
        diagnostics.push({
          from: nameSpan?.valueStart ?? from,
          to: nameSpan?.valueEnd ?? to,
          severity: "warning",
          message: `Переменная '${a.name}' не объявлена в текущей области видимости (доступны: ${Array.from(scopeVars).join(", ")}).`,
        });
      }
      break;
    }

    case "GetItem": {
      if (typeof a.target === "string") {
        if (!scopeVars.has(a.target)) {
          diagnostics.push({
            from,
            to,
            severity: "warning",
            message: `Переменная '${a.target}' не найдена в области видимости.`,
          });
        }
      } else {
        analyzeAstNode(a.target, span?.children?.get("target"), scopeVars, itemShape, diagnostics);
      }

      const targetsRootItem =
        a.target === "item" ||
        (typeof a.target === "object" &&
          a.target !== null &&
          a.target.type === "Var" &&
          a.target.name === "item");

      if (targetsRootItem && !itemShape.isArray) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message:
            "GetItem применяется к скалярному item (NumericSet порождает числа, а не массивы).",
        });
      }

      if (typeof a.index === "object" && a.index !== null) {
        analyzeAstNode(a.index, span?.children?.get("index"), scopeVars, itemShape, diagnostics);
        if (
          targetsRootItem &&
          itemShape.fixedLength !== undefined &&
          a.index.type === "Const" &&
          typeof a.index.value === "number"
        ) {
          const idx = a.index.value;
          if (idx < 0 || idx >= itemShape.fixedLength) {
            const idxSpan = span?.children?.get("index");
            diagnostics.push({
              from: idxSpan?.valueStart ?? from,
              to: idxSpan?.valueEnd ?? to,
              severity: "warning",
              message: `Индекс ${idx} выходит за границы [0..${itemShape.fixedLength - 1}] (сработает циклическая нормализация по модулю).`,
            });
          }
        }
      } else if (
        targetsRootItem &&
        itemShape.fixedLength !== undefined &&
        typeof a.index === "number" &&
        (a.index < 0 || a.index >= itemShape.fixedLength)
      ) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: `Индекс ${a.index} выходит за границы [0..${itemShape.fixedLength - 1}].`,
        });
      }
      break;
    }

    case "GetPath":
      if (!scopeVars.has(a.target)) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: `Переменная '${a.target}' не найдена в области видимости.`,
        });
      }
      if (!Array.isArray(a.path) || a.path.length === 0) {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: "GetPath требует непустой массив path.",
        });
      }
      break;

    case "And":
    case "Or": {
      if (!Array.isArray(a.conditions) || a.conditions.length === 0) {
        diagnostics.push({
          from,
          to,
          severity: "warning",
          message: `Узел ${a.type} не содержит условий в массиве conditions.`,
        });
      } else {
        const condSpans = span?.children?.get("conditions")?.elements;
        a.conditions.forEach((c, idx) =>
          analyzeAstNode(c, condSpans?.[idx], scopeVars, itemShape, diagnostics),
        );
      }
      break;
    }

    case "Not":
      analyzeAstNode(
        a.condition,
        span?.children?.get("condition"),
        scopeVars,
        itemShape,
        diagnostics,
      );
      break;

    case "Implies":
      if (a.left) {
        analyzeAstNode(a.left, span?.children?.get("left"), scopeVars, itemShape, diagnostics);
      }
      if (a.right) {
        analyzeAstNode(a.right, span?.children?.get("right"), scopeVars, itemShape, diagnostics);
      }
      break;

    case "Div":
    case "Mod": {
      analyzeAstNode(a.left, span?.children?.get("left"), scopeVars, itemShape, diagnostics);
      analyzeAstNode(a.right, span?.children?.get("right"), scopeVars, itemShape, diagnostics);
      if (a.type === "Div" && a.right && a.right.type === "Const" && a.right.value === 0) {
        const rSpan = span?.children?.get("right");
        diagnostics.push({
          from: rSpan?.valueStart ?? from,
          to: rSpan?.valueEnd ?? to,
          severity: "error",
          message: "Статическое деление на ноль в узле Div.",
        });
      }
      break;
    }

    case "Add":
    case "Sub":
    case "Mul":
    case "Equals":
    case "NotEquals":
    case "Greater":
    case "Less":
    case "GreaterOrEqual":
    case "LessOrEqual":
    case "Like": {
      if ((a.type === "Add" || a.type === "Sub") && Array.isArray(a.args)) {
        const argSpans = span?.children?.get("args")?.elements;
        a.args.forEach((arg, idx) =>
          analyzeAstNode(arg, argSpans?.[idx], scopeVars, itemShape, diagnostics),
        );
      } else {
        analyzeAstNode(a.left, span?.children?.get("left"), scopeVars, itemShape, diagnostics);
        analyzeAstNode(a.right, span?.children?.get("right"), scopeVars, itemShape, diagnostics);
      }
      break;
    }

    case "Abs":
    case "Negate":
      analyzeAstNode(a.value, span?.children?.get("value"), scopeVars, itemShape, diagnostics);
      break;

    case "Even":
    case "Odd":
      if (a.target === undefined) {
        if (itemShape.isArray) {
          diagnostics.push({
            from,
            to,
            severity: "warning",
            message: `${a.type} без target применяется ко всему item, но sourceSet порождает массивы. Укажите target (например, GetItem).`,
          });
        }
      } else if (typeof a.target === "string") {
        if (!scopeVars.has(a.target)) {
          diagnostics.push({
            from,
            to,
            severity: "warning",
            message: `Переменная '${a.target}' не найдена в области видимости.`,
          });
        }
      } else {
        analyzeAstNode(a.target, span?.children?.get("target"), scopeVars, itemShape, diagnostics);
      }
      break;

    case "Every":
    case "Exists":
    case "Count": {
      const rangeSpan = span?.children?.get("range");
      if (!a.range || typeof a.range !== "object") {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: `Квантор ${a.type} требует объект range: { start, end }.`,
        });
      } else if (
        typeof a.range.start === "number" &&
        typeof a.range.end === "number" &&
        (a.range.step === undefined || a.range.step === 1) &&
        a.range.start > a.range.end
      ) {
        diagnostics.push({
          from: rangeSpan?.valueStart ?? from,
          to: rangeSpan?.valueEnd ?? to,
          severity: "warning",
          message: `Пустой диапазон цикла: start (${a.range.start}) > end (${a.range.end}).`,
        });
      }

      const nextScope = new Set(scopeVars);
      if (typeof a.var === "string" && a.var.trim()) {
        nextScope.add(a.var);
      } else {
        diagnostics.push({
          from,
          to,
          severity: "error",
          message: `Квантор ${a.type} должен задавать имя переменной var.`,
        });
      }
      analyzeAstNode(a.body, span?.children?.get("body"), nextScope, itemShape, diagnostics);
      break;
    }

    case "ValueFrequencies":
    case "AllUnique":
    case "Sum":
    case "Min":
    case "Max":
    case "ToDigit": {
      if (typeof a.target === "string") {
        if (!scopeVars.has(a.target)) {
          diagnostics.push({
            from,
            to,
            severity: "warning",
            message: `Переменная '${a.target}' не найдена в области видимости.`,
          });
        }
      } else {
        analyzeAstNode(a.target, span?.children?.get("target"), scopeVars, itemShape, diagnostics);
      }
      break;
    }
  }
}

export function lintTaskAstJson(rawText: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (!rawText.trim()) {
    return [{ from: 0, to: 0, severity: "error", message: "JSON задачи не может быть пустым." }];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Синтаксическая ошибка JSON";
    const posMatch = msg.match(/position\s+(\d+)/i);
    const pos = posMatch ? Math.min(Number(posMatch[1]), rawText.length) : 0;
    return [
      {
        from: Math.max(0, pos - 1),
        to: Math.min(rawText.length, pos + 1),
        severity: "error",
        message: `Ошибка синтаксиса JSON: ${msg}`,
      },
    ];
  }

  const rootSpan = indexJsonSpans(rawText);
  if (!parsed || typeof parsed !== "object") {
    return [
      {
        from: 0,
        to: rawText.length,
        severity: "error",
        message: "Корень документа должен быть JSON-объектом TaskAst.",
      },
    ];
  }

  const obj = parsed as Record<string, unknown>;
  const baseScope = new Set(["item"]);
  if (obj.params && typeof obj.params === "object") {
    for (const k of Object.keys(obj.params as Record<string, unknown>)) {
      baseScope.add(k);
    }
  }

  let itemShape: SetShape = { isArray: false };

  if (!obj.sourceSet) {
    diagnostics.push({
      from: 0,
      to: Math.min(rawText.length, 20),
      severity: "error",
      message: "Отсутствует обязательное поле 'sourceSet'.",
    });
  } else {
    itemShape = analyzeSetNode(obj.sourceSet, rootSpan?.children?.get("sourceSet"), diagnostics);
  }

  if (!obj.verifier) {
    diagnostics.push({
      from: 0,
      to: Math.min(rawText.length, 20),
      severity: "error",
      message: "Отсутствует обязательное поле 'verifier'.",
    });
  } else {
    analyzeAstNode(
      obj.verifier,
      rootSpan?.children?.get("verifier"),
      baseScope,
      itemShape,
      diagnostics,
    );
  }

  return diagnostics;
}
