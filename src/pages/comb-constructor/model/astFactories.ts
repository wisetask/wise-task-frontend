import type { AstNode, SetNode, TaskAst } from "@/entities/combinatorics";

export type SetNodeType = SetNode["type"];
export type AstNodeType = AstNode["type"];

export type SelectedTarget =
  { kind: "set"; path: Array<string | number> } | { kind: "ast"; path: Array<string | number> };

export interface VisibleTreeItem {
  id: string;
  kind: "set" | "ast";
  path: Array<string | number>;
  node: SetNode | AstNode;
  parentPath: Array<string | number> | null;
  arrayKey: string | null;
  arrayIndex: number | null;
}

export interface SetMetrics {
  cardinality: number | null;
  itemLength: number | null;
  isArray: boolean;
}

function factorial(n: number): number {
  if (n < 0) return 0;
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
    if (!Number.isFinite(res)) return Number.POSITIVE_INFINITY;
  }
  return res;
}

function nCk(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const m = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= m; i++) {
    res = (res * (n - i + 1)) / i;
    if (!Number.isFinite(res)) return Number.POSITIVE_INFINITY;
  }
  return Math.round(res);
}

function nPk(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let res = 1;
  for (let i = 0; i < k; i++) {
    res *= n - i;
    if (!Number.isFinite(res)) return Number.POSITIVE_INFINITY;
  }
  return res;
}

export function estimateSetMetrics(node: SetNode): SetMetrics {
  switch (node.type) {
    case "NumericSet": {
      const card = Math.max(0, node.end - node.start + 1);
      return { cardinality: card, itemLength: null, isArray: false };
    }
    case "DecartSet": {
      let card = 1;
      for (const dim of node.dimensions) {
        const sub = estimateSetMetrics(dim);
        if (sub.cardinality === null) {
          return { cardinality: null, itemLength: node.dimensions.length, isArray: true };
        }
        card *= sub.cardinality;
      }
      return { cardinality: card, itemLength: node.dimensions.length, isArray: true };
    }
    case "CombinationSet": {
      const base = estimateSetMetrics(node.element);
      const card = base.cardinality !== null ? nCk(base.cardinality, node.length) : null;
      return { cardinality: card, itemLength: node.length, isArray: true };
    }
    case "PermutationSet": {
      const base = estimateSetMetrics(node.element);
      const len = node.length ?? base.cardinality;
      const card = base.cardinality !== null && len !== null ? nPk(base.cardinality, len) : null;
      return { cardinality: card, itemLength: len, isArray: true };
    }
    case "PermutationWithRepetitionSet": {
      const base = estimateSetMetrics(node.element);
      if (node.element.type === "EnumerationList") {
        const counts = new Map<string, number>();
        for (const v of node.element.values) {
          const k = JSON.stringify(v);
          counts.set(k, (counts.get(k) ?? 0) + 1);
        }
        let denom = 1;
        for (const c of counts.values()) {
          denom *= factorial(c);
        }
        const total = factorial(node.element.values.length);
        const card =
          Number.isFinite(total) && Number.isFinite(denom)
            ? Math.round(total / denom)
            : Number.POSITIVE_INFINITY;
        return { cardinality: card, itemLength: node.element.values.length, isArray: true };
      }
      return {
        cardinality: base.cardinality !== null ? factorial(base.cardinality) : null,
        itemLength: base.cardinality,
        isArray: true,
      };
    }
    case "DistinctSet": {
      const base = estimateSetMetrics(node.element);
      return {
        cardinality: base.cardinality,
        itemLength: base.itemLength,
        isArray: true,
      };
    }
    case "SubSet": {
      const base = estimateSetMetrics(node.element);
      if (base.cardinality === null) {
        return { cardinality: null, itemLength: null, isArray: true };
      }
      const min = Math.max(0, node.min_length ?? 0);
      const max = Math.min(base.cardinality, node.max_length ?? base.cardinality);
      let card = 0;
      for (let k = min; k <= max; k++) {
        card += nCk(base.cardinality, k);
      }
      return { cardinality: card, itemLength: min === max ? min : null, isArray: true };
    }
    case "UnionSet": {
      let upperBound = 0;
      for (const s of node.sets) {
        const sub = estimateSetMetrics(s);
        if (sub.cardinality === null) {
          return { cardinality: null, itemLength: null, isArray: false };
        }
        upperBound += sub.cardinality;
      }
      return { cardinality: upperBound, itemLength: null, isArray: false };
    }
    case "EnumerationList": {
      const firstIsArr = Array.isArray(node.values[0]);
      return {
        cardinality: node.values.length,
        itemLength: firstIsArr ? (node.values[0] as unknown[]).length : null,
        isArray: firstIsArr,
      };
    }
  }
}

export function targetId(kind: "set" | "ast", path: Array<string | number>): string {
  return `${kind}:${path.join(".")}`;
}

export function parseTargetId(id: string): SelectedTarget {
  const sep = id.indexOf(":");
  const kind = id.slice(0, sep) as "set" | "ast";
  const rawPath = id.slice(sep + 1);
  if (!rawPath) return { kind, path: [] };
  const path = rawPath.split(".").map((seg) => (/^\d+$/.test(seg) ? Number(seg) : seg));
  return { kind, path };
}

export function getChildEntries(
  kind: "set" | "ast",
  node: SetNode | AstNode,
  path: Array<string | number>,
): Array<{
  key: string;
  role: string;
  path: Array<string | number>;
  node: SetNode | AstNode;
}> {
  if (kind === "set") {
    const s = node as SetNode;
    if (
      s.type === "CombinationSet" ||
      s.type === "PermutationSet" ||
      s.type === "PermutationWithRepetitionSet" ||
      s.type === "DistinctSet" ||
      s.type === "SubSet"
    ) {
      return [{ key: "element", role: "element", path: [...path, "element"], node: s.element }];
    }
    if (s.type === "DecartSet") {
      return s.dimensions.map((dim, idx) => ({
        key: `dim-${idx}`,
        role: `ось ${idx + 1}`,
        path: [...path, "dimensions", idx],
        node: dim,
      }));
    }
    if (s.type === "UnionSet") {
      return s.sets.map((sub, idx) => ({
        key: `set-${idx}`,
        role: `множ. ${idx + 1}`,
        path: [...path, "sets", idx],
        node: sub,
      }));
    }
    return [];
  }

  const a = node as AstNode;
  switch (a.type) {
    case "GetItem": {
      const list: Array<{
        key: string;
        role: string;
        path: Array<string | number>;
        node: AstNode;
      }> = [];
      if (typeof a.target === "object" && a.target !== null) {
        list.push({ key: "target", role: "target", path: [...path, "target"], node: a.target });
      }
      if (typeof a.index === "object" && a.index !== null) {
        list.push({ key: "index", role: "index", path: [...path, "index"], node: a.index });
      }
      return list;
    }
    case "ValueFrequencies":
    case "AllUnique":
    case "Sum":
    case "Min":
    case "Max":
    case "ToDigit":
      return typeof a.target === "object" && a.target !== null
        ? [{ key: "target", role: "target", path: [...path, "target"], node: a.target }]
        : [];
    case "Even":
    case "Odd":
      return typeof a.target === "object" && a.target !== null
        ? [{ key: "target", role: "target", path: [...path, "target"], node: a.target }]
        : [];
    case "Abs":
    case "Negate":
      return [{ key: "value", role: "value", path: [...path, "value"], node: a.value }];
    case "Not":
      return [{ key: "condition", role: "not", path: [...path, "condition"], node: a.condition }];
    case "And":
    case "Or":
      return (a.conditions ?? []).map((cond, idx) => ({
        key: `cond-${idx}`,
        role: `#${idx + 1}`,
        path: [...path, "conditions", idx],
        node: cond,
      }));
    case "Implies": {
      const list: Array<{
        key: string;
        role: string;
        path: Array<string | number>;
        node: AstNode;
      }> = [];
      if (a.left) list.push({ key: "left", role: "если", path: [...path, "left"], node: a.left });
      if (a.right) list.push({ key: "right", role: "то", path: [...path, "right"], node: a.right });
      return list;
    }
    case "Every":
    case "Exists":
    case "Count":
      return [{ key: "body", role: "body", path: [...path, "body"], node: a.body }];
    case "Equals":
    case "NotEquals":
    case "Greater":
    case "Less":
    case "GreaterOrEqual":
    case "LessOrEqual":
    case "Add":
    case "Sub":
    case "Mul":
    case "Div":
    case "Mod":
    case "Like":
      return [
        { key: "left", role: "left", path: [...path, "left"], node: a.left },
        { key: "right", role: "right", path: [...path, "right"], node: a.right },
      ];
    default:
      return [];
  }
}

export function collectCollapsibleIds(kind: "set" | "ast", root: SetNode | AstNode): string[] {
  const ids: string[] = [];
  function walk(node: SetNode | AstNode, path: Array<string | number>) {
    const children = getChildEntries(kind, node, path);
    if (children.length > 0) {
      ids.push(targetId(kind, path));
      for (const child of children) {
        walk(child.node, child.path);
      }
    }
  }
  walk(root, []);
  return ids;
}

export function flattenVisibleTree(
  kind: "set" | "ast",
  root: SetNode | AstNode,
  collapsedIds: ReadonlySet<string>,
): VisibleTreeItem[] {
  const out: VisibleTreeItem[] = [];

  function walk(node: SetNode | AstNode, path: Array<string | number>) {
    const id = targetId(kind, path);
    const last = path[path.length - 1];
    const isArrayItem = typeof last === "number" && path.length >= 2;

    out.push({
      id,
      kind,
      path,
      node,
      parentPath: path.length === 0 ? null : isArrayItem ? path.slice(0, -2) : path.slice(0, -1),
      arrayKey: isArrayItem ? String(path[path.length - 2]) : null,
      arrayIndex: isArrayItem ? last : null,
    });

    if (!collapsedIds.has(id)) {
      for (const child of getChildEntries(kind, node, path)) {
        walk(child.node, child.path);
      }
    }
  }

  walk(root, []);
  return out;
}

export const SET_TYPE_OPTIONS: Array<{ value: SetNodeType; short: string; label: string }> = [
  { value: "CombinationSet", short: "CombinationSet", label: "Сочетания C(n, k)" },
  { value: "PermutationSet", short: "PermutationSet", label: "Размещения / Перестановки A(n, k)" },
  {
    value: "PermutationWithRepetitionSet",
    short: "PermutationWithRepetitionSet",
    label: "Перестановки с повторениями (мультимножество)",
  },
  { value: "DecartSet", short: "DecartSet", label: "Декартово произведение (×)" },
  { value: "NumericSet", short: "NumericSet", label: "Числовой отрезок [a..b]" },
  { value: "EnumerationList", short: "EnumerationList", label: "Перечисление элементов" },
  {
    value: "DistinctSet",
    short: "DistinctSet",
    label: "Фактор-множество по подстановкам (DistinctSet)",
  },
  { value: "SubSet", short: "SubSet", label: "Подмножества (2^X)" },
  { value: "UnionSet", short: "UnionSet", label: "Объединение множеств (∪)" },
];

export const AST_TYPE_GROUPS: Array<{
  group: string;
  items: Array<{ value: AstNodeType; label: string }>;
}> = [
  {
    group: "Логика",
    items: [
      { value: "And", label: "And — Логическое И" },
      { value: "Or", label: "Or — Логическое ИЛИ" },
      { value: "Not", label: "Not — Отрицание НЕ" },
      { value: "Implies", label: "Implies — Следование (⇒)" },
    ],
  },
  {
    group: "Сравнения и чётность",
    items: [
      { value: "Equals", label: "Equals — Равно (=)" },
      { value: "NotEquals", label: "NotEquals — Не равно (≠)" },
      { value: "Greater", label: "Greater — Больше (>)" },
      { value: "Less", label: "Less — Меньше (<)" },
      { value: "GreaterOrEqual", label: "GreaterOrEqual — Больше или равно (≥)" },
      { value: "LessOrEqual", label: "LessOrEqual — Меньше или равно (≤)" },
      { value: "Even", label: "Even — Чётное число" },
      { value: "Odd", label: "Odd — Нечётное число" },
    ],
  },
  {
    group: "Кванторы и агрегаты",
    items: [
      { value: "Count", label: "Count — Число выполнений в цикле" },
      { value: "Every", label: "Every — Для всех (∀)" },
      { value: "Exists", label: "Exists — Существует (∃)" },
      { value: "ValueFrequencies", label: "ValueFrequencies — Частоты элементов" },
      { value: "Like", label: "Like — Сравнение как мультимножеств" },
      { value: "AllUnique", label: "AllUnique — Все элементы различны" },
      { value: "ToDigit", label: "ToDigit — Склейка цифр в число" },
      { value: "Sum", label: "Sum — Сумма элементов" },
      { value: "Min", label: "Min — Минимум" },
      { value: "Max", label: "Max — Максимум" },
    ],
  },
  {
    group: "Арифметика",
    items: [
      { value: "Add", label: "Add — Сложение (+)" },
      { value: "Sub", label: "Sub — Вычитание (−)" },
      { value: "Mul", label: "Mul — Умножение (×)" },
      { value: "Div", label: "Div — Деление нацело (÷)" },
      { value: "Mod", label: "Mod — Остаток (%)" },
      { value: "Negate", label: "Negate — Унарный минус (−x)" },
      { value: "Abs", label: "Abs — Модуль |x|" },
    ],
  },
  {
    group: "Доступ и значения",
    items: [
      { value: "GetItem", label: "GetItem — Элемент по индексу [i]" },
      { value: "GetPath", label: "GetPath — Путь в объекте" },
      { value: "Var", label: "Var — Переменная (item, i...)" },
      { value: "Const", label: "Const — Константа" },
    ],
  },
];

export function cloneNode<T>(node: T): T {
  return JSON.parse(JSON.stringify(node)) as T;
}

function formatEnumValue(v: unknown): string {
  if (Array.isArray(v)) {
    return `[${v.map(formatEnumValue).join(", ")}]`;
  }
  return JSON.stringify(v);
}

export function summarizeSetNode(node: SetNode): string {
  switch (node.type) {
    case "NumericSet":
      return `[${node.start}..${node.end}]`;
    case "CombinationSet":
      return `k = ${node.length}`;
    case "PermutationSet":
      return node.length !== undefined ? `k = ${node.length}` : "все";
    case "PermutationWithRepetitionSet":
      return "мультимножество";
    case "DistinctSet": {
      const cnt = node.substitutions?.length ?? 0;
      return cnt > 0 ? `базис: ${cnt}` : "уникальные";
    }
    case "DecartSet":
      return `${node.dimensions.length} осей`;
    case "SubSet":
      return `${node.min_length ?? 0}..${node.max_length ?? "n"}`;
    case "UnionSet":
      return `${node.sets.length} множ.`;
    case "EnumerationList": {
      const preview = node.values.slice(0, 4).map(formatEnumValue).join(", ");
      return `{${preview}${node.values.length > 4 ? ", …" : ""}}`;
    }
  }
}

export function summarizeAstNode(node: AstNode): string {
  switch (node.type) {
    case "Const":
      return `= ${formatEnumValue(node.value)}`;
    case "Var":
      return `$${node.name}`;
    case "GetItem": {
      const idx =
        typeof node.index === "number"
          ? node.index
          : node.index.type === "Const"
            ? node.index.value
            : node.index.type === "Var"
              ? `$${node.index.name}`
              : "…";
      return `[${idx}]`;
    }
    case "GetPath":
      return `${node.target}.${node.path.join(".")}`;
    case "Every":
    case "Exists":
    case "Count": {
      const stepStr =
        node.range.step !== undefined && node.range.step !== 1 ? `, step=${node.range.step}` : "";
      return `${node.var} ∈ [${node.range.start}..${node.range.end}${stepStr}]`;
    }
    case "ValueFrequencies":
      return node.axis !== undefined ? `axis=${node.axis}` : "";
    case "Even":
    case "Odd":
      return node.target === undefined
        ? "(item)"
        : typeof node.target === "string"
          ? `($${node.target})`
          : "";
    case "And":
    case "Or":
      return `(${node.conditions?.length ?? 0})`;
    case "Equals":
      return `= ${node.right.type === "Const" ? formatEnumValue(node.right.value) : "…"}`;
    case "NotEquals":
      return `≠ ${node.right.type === "Const" ? formatEnumValue(node.right.value) : "…"}`;
    case "Greater":
      return `> ${node.right.type === "Const" ? formatEnumValue(node.right.value) : "…"}`;
    case "Less":
      return `< ${node.right.type === "Const" ? formatEnumValue(node.right.value) : "…"}`;
    case "GreaterOrEqual":
      return `≥ ${node.right.type === "Const" ? formatEnumValue(node.right.value) : "…"}`;
    case "LessOrEqual":
      return `≤ ${node.right.type === "Const" ? formatEnumValue(node.right.value) : "…"}`;
    case "Add":
      return "+";
    case "Sub":
      return "−";
    case "Mul":
      return "×";
    case "Div":
      return "÷";
    case "Mod":
      return "%";
    case "Like":
      return "~";
    case "ToDigit":
      return "число из цифр";
    case "AllUnique":
      return "все различны";
    case "Sum":
      return "сумма";
    case "Min":
      return "мин.";
    case "Max":
      return "макс.";
    default:
      return "";
  }
}

export function createDefaultSetNode(type: SetNodeType): SetNode {
  switch (type) {
    case "NumericSet":
      return { type: "NumericSet", start: 1, end: 6 };
    case "CombinationSet":
      return {
        type: "CombinationSet",
        length: 2,
        element: { type: "NumericSet", start: 1, end: 6 },
      };
    case "PermutationSet":
      return {
        type: "PermutationSet",
        length: 3,
        element: { type: "NumericSet", start: 1, end: 5 },
      };
    case "PermutationWithRepetitionSet":
      return {
        type: "PermutationWithRepetitionSet",
        element: { type: "EnumerationList", values: [1, 1, 2, 2] },
      };
    case "DistinctSet":
      return {
        type: "DistinctSet",
        element: {
          type: "DecartSet",
          dimensions: [
            { type: "NumericSet", start: 0, end: 1 },
            { type: "NumericSet", start: 0, end: 1 },
            { type: "NumericSet", start: 0, end: 1 },
            { type: "NumericSet", start: 0, end: 1 },
          ],
        },
        substitutions: [[2, 3, 4, 1]],
      };
    case "DecartSet":
      return {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 1, end: 6 },
          { type: "NumericSet", start: 1, end: 6 },
        ],
      };
    case "SubSet":
      return {
        type: "SubSet",
        min_length: 0,
        max_length: 3,
        element: { type: "NumericSet", start: 1, end: 4 },
      };
    case "UnionSet":
      return {
        type: "UnionSet",
        sets: [
          { type: "NumericSet", start: 1, end: 3 },
          { type: "NumericSet", start: 4, end: 6 },
        ],
      };
    case "EnumerationList":
      return { type: "EnumerationList", values: [1, 2, 3, 4] };
  }
}

export function createDefaultAstNode(type: AstNodeType): AstNode {
  switch (type) {
    case "Const":
      return { type: "Const", value: 0 };
    case "Var":
      return { type: "Var", name: "item" };
    case "GetItem":
      return {
        type: "GetItem",
        target: { type: "Var", name: "item" },
        index: { type: "Const", value: 0 },
      };
    case "Tuple":
      return {
        type: "Tuple",
        elements: [{ type: "Const", value: 0 }],
      };
    case "GetPath":
      return { type: "GetPath", target: "item", path: [0] };
    case "ValueFrequencies":
      return { type: "ValueFrequencies", target: { type: "Var", name: "item" } };
    case "Negate":
      return { type: "Negate", value: { type: "Var", name: "item" } };
    case "Abs":
      return { type: "Abs", value: { type: "Var", name: "item" } };
    case "Even":
    case "Odd":
      return {
        type,
        target: {
          type: "GetItem",
          target: { type: "Var", name: "item" },
          index: { type: "Const", value: 0 },
        },
      };
    case "Like":
      return {
        type: "Like",
        left: { type: "Var", name: "item" },
        right: { type: "Const", value: [1, 2] },
      };
    case "ToDigit":
      return {
        type: "ToDigit",
        target: { type: "Var", name: "item" },
      };
    case "Not":
      return {
        type: "Not",
        condition: {
          type: "Equals",
          left: {
            type: "GetItem",
            target: { type: "Var", name: "item" },
            index: { type: "Const", value: 0 },
          },
          right: { type: "Const", value: 1 },
        },
      };
    case "And":
    case "Or":
      return {
        type,
        conditions: [createDefaultAstNode("Equals"), createDefaultAstNode("Equals")],
      };
    case "Implies":
      return {
        type: "Implies",
        left: createDefaultAstNode("Equals"),
        right: createDefaultAstNode("Equals"),
      };
    case "Equals":
    case "NotEquals":
    case "Greater":
    case "Less":
    case "GreaterOrEqual":
    case "LessOrEqual":
      return {
        type,
        left: {
          type: "GetItem",
          target: { type: "Var", name: "item" },
          index: { type: "Const", value: 0 },
        },
        right: { type: "Const", value: 1 },
      };
    case "Add":
    case "Sub":
    case "Mul":
    case "Div":
    case "Mod":
      return {
        type,
        left: {
          type: "GetItem",
          target: { type: "Var", name: "item" },
          index: { type: "Const", value: 0 },
        },
        right: {
          type: "GetItem",
          target: { type: "Var", name: "item" },
          index: { type: "Const", value: 1 },
        },
      };
    case "Every":
    case "Exists":
    case "Count":
      return {
        type,
        var: "i",
        range: { start: 0, end: 1 },
        body: {
          type: "Equals",
          left: {
            type: "GetItem",
            target: { type: "Var", name: "item" },
            index: { type: "Var", name: "i" },
          },
          right: { type: "Const", value: 1 },
        },
      };
    case "AllUnique":
    case "Sum":
    case "Min":
    case "Max":
      return { type, target: { type: "Var", name: "item" } };
  }
}

export function createEmptyCombTask(): TaskAst {
  return {
    id: crypto.randomUUID(),
    metadata: {
      name: "",
      desc: "",
      category: "",
      tags: [],
    },
    systemInfo: {
      isAutoConverted: false,
      sourceFormat: "native-json",
      isBuiltIn: false,
    },
    sourceSet: {
      type: "CombinationSet",
      length: 2,
      element: { type: "NumericSet", start: 1, end: 6 },
    },
    verifier: {
      type: "Equals",
      left: {
        type: "Add",
        left: {
          type: "GetItem",
          target: { type: "Var", name: "item" },
          index: { type: "Const", value: 0 },
        },
        right: {
          type: "GetItem",
          target: { type: "Var", name: "item" },
          index: { type: "Const", value: 1 },
        },
      },
      right: { type: "Const", value: 7 },
    },
  };
}

export function isSimpleAstLeaf(node: AstNode | string | number | undefined): boolean {
  if (node === undefined || typeof node === "string" || typeof node === "number") return true;
  if (node.type === "Const" || node.type === "Var") return true;
  if (node.type === "GetItem" && isSimpleAstLeaf(node.target) && isSimpleAstLeaf(node.index)) {
    return true;
  }
  return false;
}

export function formatAstInline(node: AstNode | string | number): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);

  switch (node.type) {
    case "Const":
      return JSON.stringify(node.value);
    case "Var":
      return node.name;
    case "GetItem":
      return `${formatAstInline(node.target)}[${formatAstInline(node.index)}]`;
    case "GetPath":
      return `${node.target}${node.path.map((p) => `[${formatAstInline(p)}]`).join("")}`;
    case "ValueFrequencies": {
      const target = formatAstInline(node.target);
      return node.axis !== undefined ? `freq(${target}, axis=${node.axis})` : `freq(${target})`;
    }
    case "Negate":
      return `-${formatAstInline(node.value)}`;
    case "Abs":
      return `|${formatAstInline(node.value)}|`;
    case "Even":
      return `even(${node.target ? formatAstInline(node.target) : "item"})`;
    case "Odd":
      return `odd(${node.target ? formatAstInline(node.target) : "item"})`;
    case "ToDigit":
      return `toDigit(${formatAstInline(node.target)})`;
    case "AllUnique":
      return `unique(${formatAstInline(node.target)})`;
    case "Sum":
      return `sum(${formatAstInline(node.target)})`;
    case "Min":
      return `min(${formatAstInline(node.target)})`;
    case "Max":
      return `max(${formatAstInline(node.target)})`;
    case "Not":
      return `!${formatAstInline(node.condition)}`;
    case "Equals":
      return `${formatAstInline(node.left)} == ${formatAstInline(node.right)}`;
    case "NotEquals":
      return `${formatAstInline(node.left)} != ${formatAstInline(node.right)}`;
    case "Greater":
      return `${formatAstInline(node.left)} > ${formatAstInline(node.right)}`;
    case "Less":
      return `${formatAstInline(node.left)} < ${formatAstInline(node.right)}`;
    case "GreaterOrEqual":
      return `${formatAstInline(node.left)} >= ${formatAstInline(node.right)}`;
    case "LessOrEqual":
      return `${formatAstInline(node.left)} <= ${formatAstInline(node.right)}`;
    case "Add":
      return `${formatAstInline(node.left)} + ${formatAstInline(node.right)}`;
    case "Sub":
      return `${formatAstInline(node.left)} - ${formatAstInline(node.right)}`;
    case "Mul":
      return `${formatAstInline(node.left)} * ${formatAstInline(node.right)}`;
    case "Div":
      return `${formatAstInline(node.left)} / ${formatAstInline(node.right)}`;
    case "Mod":
      return `${formatAstInline(node.left)} % ${formatAstInline(node.right)}`;
    case "Like":
      return `${formatAstInline(node.left)} ~ ${formatAstInline(node.right)}`;
    default:
      return node.type;
  }
}

export function shouldInlineChildren(kind: "set" | "ast", node: SetNode | AstNode): boolean {
  if (kind === "set") return false;
  const a = node as AstNode;
  if (a.type === "GetItem") {
    return isSimpleAstLeaf(a.target) && isSimpleAstLeaf(a.index);
  }
  if (
    a.type === "Equals" ||
    a.type === "NotEquals" ||
    a.type === "Greater" ||
    a.type === "Less" ||
    a.type === "GreaterOrEqual" ||
    a.type === "LessOrEqual" ||
    a.type === "Add" ||
    a.type === "Sub" ||
    a.type === "Mul" ||
    a.type === "Div" ||
    a.type === "Mod" ||
    a.type === "Like"
  ) {
    return isSimpleAstLeaf(a.left) && isSimpleAstLeaf(a.right);
  }
  if (
    a.type === "ValueFrequencies" ||
    a.type === "ToDigit" ||
    a.type === "AllUnique" ||
    a.type === "Sum" ||
    a.type === "Min" ||
    a.type === "Max" ||
    a.type === "Even" ||
    a.type === "Odd"
  ) {
    return isSimpleAstLeaf(a.target);
  }
  if (a.type === "Abs" || a.type === "Negate") {
    return isSimpleAstLeaf(a.value);
  }
  return false;
}
