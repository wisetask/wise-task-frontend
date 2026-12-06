import type { AstNode } from "@/entities/combinatorics";

export type HelpSectionId = "quickstart" | "sets" | "ast" | "recipes" | "shortcuts";

export interface HelpSectionMeta {
  id: HelpSectionId;
  label: string;
  shortLabel: string;
}

export interface SetDocItem {
  type: string;
  title: string;
  summary: string;
  params: Array<{ name: string; desc: string }>;
  itemFormat: string;
  cardinalityFormula: string;
  exampleJson: string;
}

export interface AstDocItem {
  type: string;
  signature: string;
  description: string;
  pitfall?: string;
}

export interface AstDocGroup {
  groupId: string;
  title: string;
  items: AstDocItem[];
}

export interface AstRecipeItem {
  id: string;
  title: string;
  badge: string;
  description: string;
  expectedSourceSet: string;
  ast: AstNode;
}

export interface ShortcutDocItem {
  keys: string[];
  action: string;
  context: string;
}

export const HELP_SECTIONS: HelpSectionMeta[] = [
  { id: "quickstart", label: "Быстрый старт", shortLabel: "Старт" },
  { id: "sets", label: "Множества (SetNode)", shortLabel: "Множества" },
  { id: "ast", label: "Узлы AST", shortLabel: "Узлы AST" },
  { id: "recipes", label: "Рецепты AST", shortLabel: "Рецепты" },
  { id: "shortcuts", label: "Горячие клавиши", shortLabel: "Клавиши" },
];

export const SET_DOCS: SetDocItem[] = [
  {
    type: "NumericSet",
    title: "Числовой отрезок [start..end]",
    summary: "Генерирует последовательность целых чисел от start до end включительно с шагом 1.",
    params: [
      { name: "start", desc: "Начальное целое число (включительно)." },
      { name: "end", desc: "Конечное целое число (включительно)." },
    ],
    itemFormat: "number (например: 1, 2, 3, 4, 5, 6)",
    cardinalityFormula: "|Ω| = max(0, end − start + 1)",
    exampleJson: JSON.stringify({ type: "NumericSet", start: 1, end: 6 }, null, 2),
  },
  {
    type: "CombinationSet",
    title: "Сочетания без повторений C(n, k)",
    summary: "Генерирует все неупорядоченные выборки длины length из базового множества element.",
    params: [
      { name: "length", desc: "Размер выборки k (целое число ≥ 0)." },
      { name: "element", desc: "Дочерний узел SetNode, задающий исходное множество мощности n." },
    ],
    itemFormat: "T[] — массив длины k без повторяющихся элементов (например: [1, 3, 5])",
    cardinalityFormula: "|Ω| = C(n, k) = n! / (k! · (n − k)!)",
    exampleJson: JSON.stringify(
      {
        type: "CombinationSet",
        length: 3,
        element: { type: "NumericSet", start: 1, end: 5 },
      },
      null,
      2,
    ),
  },
  {
    type: "PermutationSet",
    title: "Размещения A(n, k) и перестановки P(n)",
    summary:
      "Генерирует упорядоченные выборки без повторений длины length. Если length не задан — полные перестановки.",
    params: [
      {
        name: "length?",
        desc: "Опциональная длина размещения k. Пусто = полная перестановка (k = n).",
      },
      { name: "element", desc: "Дочерний узел SetNode, задающий исходное множество мощности n." },
    ],
    itemFormat: "T[] — упорядоченный массив длины k (например: [2, 1, 3])",
    cardinalityFormula: "|Ω| = A(n, k) = n! / (n − k)!  (при k = n: |Ω| = n!)",
    exampleJson: JSON.stringify(
      {
        type: "PermutationSet",
        length: 3,
        element: { type: "NumericSet", start: 1, end: 5 },
      },
      null,
      2,
    ),
  },
  {
    type: "DecartSet",
    title: "Декартово произведение (A₁ × A₂ × … × Aₘ)",
    summary:
      "Генерирует все кортежи, где i-й компонент берётся из i-й оси dimensions. Используется для бросков кубиков, кодов и составных объектов (например, «карта = [номинал, масть]»).",
    params: [{ name: "dimensions", desc: "Массив узлов SetNode[] — список осей произведения." }],
    itemFormat: "[T₁, T₂, …, Tₘ] — кортеж фиксированной длины m",
    cardinalityFormula: "|Ω| = |A₁| × |A₂| × … × |Aₘ|",
    exampleJson: JSON.stringify(
      {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 6, end: 14 },
          { type: "NumericSet", start: 1, end: 4 },
        ],
      },
      null,
      2,
    ),
  },
  {
    type: "SubSet",
    title: "Булеан / подмножества заданной мощности",
    summary:
      "Перебирает все подмножества базового множества element, мощность которых лежит в пределах [min_length..max_length].",
    params: [
      { name: "min_length?", desc: "Минимальный размер подмножества (по умолчанию 0)." },
      { name: "max_length?", desc: "Максимальный размер подмножества (по умолчанию n)." },
      { name: "element", desc: "Базовое множество мощности n." },
    ],
    itemFormat: "T[] — массив элементов подмножества переменной длины от min_length до max_length",
    cardinalityFormula: "|Ω| = Σ C(n, k) для k ∈ [min_length..max_length]  (при 0..n: 2ⁿ)",
    exampleJson: JSON.stringify(
      {
        type: "SubSet",
        min_length: 1,
        max_length: 3,
        element: { type: "NumericSet", start: 1, end: 4 },
      },
      null,
      2,
    ),
  },
  {
    type: "UnionSet",
    title: "Теоретико-множественное объединение (S₁ ∪ S₂ ∪ …)",
    summary:
      "Объединяет исходы из нескольких множеств sets с автоматической дедупликацией (через JSON-сериализацию элемента).",
    params: [{ name: "sets", desc: "Массив объединяемых множеств SetNode[]." }],
    itemFormat: "T — тип элементов входящих множеств",
    cardinalityFormula: "|Ω| = |S₁ ∪ S₂ ∪ … ∪ Sₘ| (только уникальные элементы)",
    exampleJson: JSON.stringify(
      {
        type: "UnionSet",
        sets: [
          { type: "NumericSet", start: 1, end: 3 },
          { type: "NumericSet", start: 3, end: 6 },
        ],
      },
      null,
      2,
    ),
  },
  {
    type: "EnumerationList",
    title: "Явное перечисление констант",
    summary: "Задаёт конечный список произвольных значений (числа, строки или вложенные кортежи).",
    params: [
      {
        name: "values",
        desc: "Массив элементов unknown[] (например: [1, 2, 5, 10] или [[1, 2], [3, 4]]).",
      },
    ],
    itemFormat: "T — конкретный элемент из массива values",
    cardinalityFormula: "|Ω| = values.length",
    exampleJson: JSON.stringify({ type: "EnumerationList", values: [2, 3, 5, 7, 11] }, null, 2),
  },
];

export const AST_DOC_GROUPS: AstDocGroup[] = [
  {
    groupId: "logic",
    title: "Логические связки",
    items: [
      {
        type: "And",
        signature: "And(conditions: AstNode[]) → boolean",
        description:
          "Возвращает true, если все условия в массиве conditions истинны (ленивое вычисление).",
      },
      {
        type: "Or",
        signature: "Or(conditions: AstNode[]) → boolean",
        description: "Возвращает true, если хотя бы одно условие в массиве conditions истинно.",
      },
      {
        type: "Not",
        signature: "Not(condition: AstNode) → boolean",
        description: "Логическое отрицание результата дочернего узла condition.",
      },
      {
        type: "Implies",
        signature: "Implies(left: AstNode, right: AstNode) → boolean",
        description: "Импликация (left ⇒ right). Эквивалентно Or(Not(left), right).",
      },
    ],
  },
  {
    groupId: "compare",
    title: "Операторы сравнения",
    items: [
      {
        type: "Equals / NotEquals",
        signature: "Equals(left, right) | NotEquals(left, right) → boolean",
        description: "Строгое сравнение (=== / !==) значений левого и правого операндов.",
        pitfall:
          "Не сравнивайте напрямую два массива (например, item === [1, 2]) — в JS массивы сравниваются по ссылке. Сравнивайте поэлементно.",
      },
      {
        type: "Greater / Less / GreaterOrEqual / LessOrEqual",
        signature: "Greater(left, right) | Less | GreaterOrEqual | LessOrEqual → boolean",
        description: "Числовые сравнения (>, <, ≥, ≤). Булевы значения приводятся к 1 / 0.",
      },
    ],
  },
  {
    groupId: "quantifiers",
    title: "Кванторы и частотный анализ",
    items: [
      {
        type: "Count",
        signature: "Count(var, range: { start, end }, body) → number",
        description:
          "Пробегает целочисленной переменной var отрезок [start..end] включительно и возвращает количество итераций, на которых body вернул true.",
        pitfall:
          "Диапазон range задаётся включительно [start..end], а индексация массивов в GetItem идёт с 0! Для массива из k элементов используйте range: { start: 0, end: k - 1 }.",
      },
      {
        type: "Every",
        signature: "Every(var, range: { start, end }, body) → boolean",
        description:
          "Квантор всеобщности (∀). Возвращает true, если body истинно для всех значений var ∈ [start..end].",
      },
      {
        type: "Exists",
        signature: "Exists(var, range: { start, end }, body) → boolean",
        description:
          "Квантор существования (∃). Возвращает true, если найдётся хотя бы одно var ∈ [start..end], при котором body истинно.",
      },
      {
        type: "ValueFrequencies",
        signature: "ValueFrequencies(target, axis?: number) → number[]",
        description:
          "Подсчитывает частоты одинаковых элементов в массиве target (или по проекции axis для двумерных кортежей), дополняет нулями до длины target и возвращает отсортированный по возрастанию массив частот.",
        pitfall:
          "Массив возвращается отсортированным по возрастанию! Например, для покерного каре из 5 карт (4 туза + 1 король) результат равен [0, 0, 0, 1, 4].",
      },
    ],
  },
  {
    groupId: "aggregates",
    title: "Агрегаторы по массиву",
    items: [
      {
        type: "AllUnique",
        signature: "AllUnique(target: AstNode | string) → boolean",
        description:
          "Проверяет, что все элементы массива target попарно различны (работает и для вложенных массивов/объектов).",
      },
      {
        type: "Sum / Min / Max",
        signature: "Sum(target) | Min(target) | Max(target) → number",
        description: "Вычисляет сумму, минимум или максимум элементов числового массива target.",
      },
    ],
  },
  {
    groupId: "math",
    title: "Арифметика",
    items: [
      {
        type: "Add / Sub / Mul",
        signature: "Add(left, right, args?) | Sub(left, right) | Mul(left, right) → number",
        description:
          "Сложение, вычитание и умножение чисел. Узел Add также поддерживает массив args для суммы нескольких слагаемых.",
      },
      {
        type: "Div / Mod",
        signature: "Div(left, right) | Mod(left, right) → number",
        description: "Целочисленное деление (Math.trunc(a / b)) и остаток от деления (a % b).",
        pitfall: "Деление на 0 вызывает AstEvaluationError и прерывает перебор.",
      },
      {
        type: "Abs",
        signature: "Abs(value: AstNode) → number",
        description: "Модуль числа |value|.",
      },
    ],
  },
  {
    groupId: "access",
    title: "Доступ к данным и значения",
    items: [
      {
        type: "Var",
        signature: "Var(name: string) → EvalValue",
        description:
          'Читает переменную из окружения. Корневой исход всегда доступен под именем "item", а внутри циклов добавляется переменная итерации (например, "i").',
      },
      {
        type: "Const",
        signature: "Const(value: number | boolean | string) → EvalValue",
        description: "Литеральная константа.",
      },
      {
        type: "GetItem",
        signature: "GetItem(target: AstNode | string, index: AstNode | number) → EvalValue",
        description: "Извлекает элемент массива target по индексу index.",
        pitfall:
          "Индексация строго с 0! Отрицательные индексы нормализуются по модулю длины массива (как в Python: -1 — последний элемент).",
      },
      {
        type: "GetPath",
        signature: "GetPath(target: string, path: Array<AstNode | string | number>) → EvalValue",
        description:
          "Последовательный доступ по цепочке индексов/ключей от переменной target (например, target='item', path=[0, 1] эквивалентно item[0][1]).",
      },
    ],
  },
];

export const AST_RECIPES: AstRecipeItem[] = [
  {
    id: "count-equals-x",
    title: "Ровно K элементов равны заданному значению X",
    badge: "Count + GetItem",
    description:
      "Подсчитывает, сколько элементов в массиве item (длины 5, индексы 0..4) равны числу 6, и проверяет, что таких элементов ровно 2.",
    expectedSourceSet: "CombinationSet / PermutationSet / DecartSet длины 5",
    ast: {
      type: "Equals",
      left: {
        type: "Count",
        var: "i",
        range: { start: 0, end: 4 },
        body: {
          type: "Equals",
          left: {
            type: "GetItem",
            target: { type: "Var", name: "item" },
            index: { type: "Var", name: "i" },
          },
          right: { type: "Const", value: 6 },
        },
      },
      right: { type: "Const", value: 2 },
    },
  },
  {
    id: "all-unique-check",
    title: "Все элементы в наборе попарно различны",
    badge: "AllUnique",
    description:
      "Полезно для DecartSet (например, кодовые замки или броски кубиков), где по умолчанию разрешены повторения.",
    expectedSourceSet: "DecartSet из нескольких NumericSet",
    ast: {
      type: "AllUnique",
      target: { type: "Var", name: "item" },
    },
  },
  {
    id: "card-deck-2d",
    title: "Двумерный DecartSet: «карта = [номинал, масть]»",
    badge: "Вложенный GetItem",
    description:
      "Для руки из 5 карт (CombinationSet length=5 из DecartSet [номинал 6..14, масть 1..4]) проверяет, что в руке ровно 2 туза (номинал = 14). Внешний GetItem берёт i-ю карту, внутренний — ось 0 (номинал).",
    expectedSourceSet: "CombinationSet(5) из DecartSet([6..14], [1..4])",
    ast: {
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
  },
  {
    id: "frequencies-full-house",
    title: "Подсчёт частот: комбинация «Фулл-хаус» (3 + 2)",
    badge: "ValueFrequencies",
    description:
      "Для 5 карт (CombinationSet length=5 из [номинал, масть]) вычисляет частоты по оси 0 (номиналы) и проверяет, что максимальная частота равна 3, а предпоследняя — 2 (массив частот имеет вид [0, 0, 0, 2, 3]).",
    expectedSourceSet: "CombinationSet(5) из DecartSet([6..14], [1..4])",
    ast: {
      type: "And",
      conditions: [
        {
          type: "Equals",
          left: {
            type: "GetItem",
            target: {
              type: "ValueFrequencies",
              target: { type: "Var", name: "item" },
              axis: 0,
            },
            index: { type: "Const", value: 4 },
          },
          right: { type: "Const", value: 3 },
        },
        {
          type: "Equals",
          left: {
            type: "GetItem",
            target: {
              type: "ValueFrequencies",
              target: { type: "Var", name: "item" },
              axis: 0,
            },
            index: { type: "Const", value: 3 },
          },
          right: { type: "Const", value: 2 },
        },
      ],
    },
  },
];

export const SHORTCUT_DOCS: ShortcutDocItem[] = [
  {
    keys: ["F1", "?"],
    action: "Открыть или закрыть интерактивную справку",
    context: "Везде в конструкторе (вне полей ввода)",
  },
  {
    keys: ["ПКМ"],
    action: "Открыть контекстное меню узла (добавить ветку, обернуть в Not/And/Or, развернуть)",
    context: "Дерево AST",
  },
  {
    keys: ["Ctrl + Click", "Shift + Click"],
    action: "Точечное или диапазонное мультивыделение узлов дерева",
    context: "Дерево AST",
  },
  {
    keys: ["↑", "↓", "←", "→"],
    action: "Навигация по видимым узлам, сворачивание и разворачивание веток",
    context: "Дерево AST",
  },
  {
    keys: ["Ctrl + C", "Ctrl + V"],
    action: "Копировать узел в буфер и вставить внутрь контейнера или заменить выбранный",
    context: "Дерево AST",
  },
  {
    keys: ["Ctrl + D"],
    action: "Дублировать выделенные ветки внутри списков (And, Or, DecartSet, UnionSet)",
    context: "Дерево AST",
  },
  {
    keys: ["Del", "Backspace"],
    action: "Удалить выделенные ветки списка или сбросить одиночный узел",
    context: "Дерево AST",
  },
  {
    keys: ["Ctrl + Z", "Ctrl + Shift + Z"],
    action: "Отмена (Undo) и возврат (Redo) изменений дерева (до 40 шагов)",
    context: "Дерево AST",
  },
  {
    keys: ["Ctrl + A", "Esc"],
    action: "Выделить все узлы активного дерева / снять мультивыделение",
    context: "Дерево AST",
  },
  {
    keys: ["Ctrl + Enter"],
    action: "Сохранить или обновить задачу в базе данных (IndexedDB)",
    context: "Везде в конструкторе",
  },
];
