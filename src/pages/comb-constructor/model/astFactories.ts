import type { AstNode, SetNode, TaskAst } from "@/entities/combinatorics";

export type SetNodeType = SetNode["type"];
export type AstNodeType = AstNode["type"];

export type SelectedTarget =
  { kind: "set"; path: Array<string | number> } | { kind: "ast"; path: Array<string | number> };

export interface CombTaskTemplate {
  id: string;
  title: string;
  note: string;
  build: () => Pick<TaskAst, "metadata" | "sourceSet" | "verifier">;
}

export const SET_TYPE_OPTIONS: Array<{ value: SetNodeType; short: string; label: string }> = [
  { value: "CombinationSet", short: "CombinationSet", label: "Сочетания C(n, k)" },
  { value: "PermutationSet", short: "PermutationSet", label: "Перестановки A(n, k)" },
  { value: "DecartSet", short: "DecartSet", label: "Декартово произведение (×)" },
  { value: "NumericSet", short: "NumericSet", label: "Числовой отрезок [a..b]" },
  { value: "SubSet", short: "SubSet", label: "Подмножества (2^X)" },
  { value: "EnumerationList", short: "EnumerationList", label: "Перечисление элементов" },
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
    group: "Сравнения",
    items: [
      { value: "Equals", label: "Equals — Равно (=)" },
      { value: "NotEquals", label: "NotEquals — Не равно (≠)" },
      { value: "Greater", label: "Greater — Больше (>)" },
      { value: "Less", label: "Less — Меньше (<)" },
      { value: "GreaterOrEqual", label: "GreaterOrEqual — Больше или равно (≥)" },
      { value: "LessOrEqual", label: "LessOrEqual — Меньше или равно (≤)" },
    ],
  },
  {
    group: "Кванторы и агрегаты",
    items: [
      { value: "Count", label: "Count — Число выполнений в цикле" },
      { value: "Every", label: "Every — Для всех (∀)" },
      { value: "Exists", label: "Exists — Существует (∃)" },
      { value: "ValueFrequencies", label: "ValueFrequencies — Частоты элементов" },
      { value: "AllUnique", label: "AllUnique — Все элементы различны" },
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

export const COMB_TASK_TEMPLATES: CombTaskTemplate[] = [
  {
    id: "dice-sum",
    title: "Два кубика",
    note: "Декартово [1..6]², сумма = 7",
    build: () => ({
      metadata: {
        name: "Сумма очков на двух кубиках",
        desc: "Бросают два игральных кубика. Найдите количество исходов, при которых сумма выпавших очков равна 7.",
        category: "Размещения",
        tags: ["кубики"],
      },
      sourceSet: {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 1, end: 6 },
          { type: "NumericSet", start: 1, end: 6 },
        ],
      },
      verifier: {
        type: "Equals",
        left: { type: "Sum", target: { type: "Var", name: "item" } },
        right: { type: "Const", value: 7 },
      },
    }),
  },
  {
    id: "deck-36",
    title: "Колода 36 карт",
    note: "C(36, 5), подсчёт по масти",
    build: () => ({
      metadata: {
        name: "Два туза из 36 карт",
        desc: "Из колоды в 36 карт случайным образом выбирают 5 карт. Сколько существует наборов, содержащих ровно 2 туза?",
        category: "Сочетания",
        tags: ["колода", "36 карт"],
      },
      sourceSet: {
        type: "CombinationSet",
        length: 5,
        element: {
          type: "DecartSet",
          dimensions: [
            { type: "NumericSet", start: 6, end: 14 },
            { type: "NumericSet", start: 1, end: 4 },
          ],
        },
      },
      verifier: {
        type: "Equals",
        left: {
          type: "Count",
          var: "i",
          range: { start: 0, end: 4 },
          body: {
            type: "Equals",
            left: {
              type: "GetItem",
              target: {
                type: "GetItem",
                target: { type: "Var", name: "item" },
                index: { type: "Var", name: "i" },
              },
              index: { type: "Const", value: 0 },
            },
            right: { type: "Const", value: 14 },
          },
        },
        right: { type: "Const", value: 2 },
      },
    }),
  },
  {
    id: "derangements",
    title: "Беспорядки",
    note: "Перестановки без неподвижных точек",
    build: () => ({
      metadata: {
        name: "Перестановки без неподвижных точек",
        desc: "Сколько существует перестановок чисел от 1 до 5, в которых ни одно число не стоит на своём месте?",
        category: "Перестановки",
        tags: ["беспорядки"],
      },
      sourceSet: {
        type: "PermutationSet",
        element: { type: "NumericSet", start: 1, end: 5 },
      },
      verifier: {
        type: "Every",
        var: "i",
        range: { start: 0, end: 4 },
        body: {
          type: "NotEquals",
          left: {
            type: "GetItem",
            target: { type: "Var", name: "item" },
            index: { type: "Var", name: "i" },
          },
          right: {
            type: "Add",
            left: { type: "Var", name: "i" },
            right: { type: "Const", value: 1 },
          },
        },
      },
    }),
  },
];

export function cloneNode<T>(node: T): T {
  return JSON.parse(JSON.stringify(node)) as T;
}

export function summarizeSetNode(node: SetNode): string {
  switch (node.type) {
    case "NumericSet":
      return `[${node.start}..${node.end}]`;
    case "CombinationSet":
      return `k = ${node.length}`;
    case "PermutationSet":
      return node.length !== undefined ? `k = ${node.length}` : "все";
    case "DecartSet":
      return `${node.dimensions.length} осей`;
    case "SubSet":
      return `${node.min_length ?? 0}..${node.max_length ?? "n"}`;
    case "UnionSet":
      return `${node.sets.length} множ.`;
    case "EnumerationList":
      return `{${node.values.slice(0, 4).join(", ")}${node.values.length > 4 ? ", …" : ""}}`;
  }
}

export function summarizeAstNode(node: AstNode): string {
  switch (node.type) {
    case "Const":
      return `= ${JSON.stringify(node.value)}`;
    case "Var":
      return `$${node.name}`;
    case "GetItem": {
      const idx =
        typeof node.index === "number"
          ? node.index
          : node.index.type === "Const"
            ? node.index.value
            : "…";
      return `[${idx}]`;
    }
    case "GetPath":
      return `${node.target}.${node.path.join(".")}`;
    case "Every":
    case "Exists":
    case "Count":
      return `${node.var} ∈ [${node.range.start}..${node.range.end}]`;
    case "ValueFrequencies":
      return node.axis !== undefined ? `axis=${node.axis}` : "";
    case "And":
    case "Or":
      return `(${node.conditions?.length ?? 0})`;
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
    case "GetPath":
      return { type: "GetPath", target: "item", path: [0] };
    case "ValueFrequencies":
      return { type: "ValueFrequencies", target: { type: "Var", name: "item" } };
    case "Abs":
      return { type: "Abs", value: { type: "Var", name: "item" } };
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
