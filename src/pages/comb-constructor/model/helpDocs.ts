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
    type: "PermutationWithRepetitionSet",
    title: "Перестановки мультимножества (с повторениями)",
    summary:
      "Генерирует все уникальные перестановки элементов базового множества element, учитывая кратность одинаковых элементов (анаграммы слов с повторяющимися буквами).",
    params: [
      {
        name: "element",
        desc: "Базовое мультимножество (обычно EnumerationList с повторяющимися значениями).",
      },
    ],
    itemFormat: "T[] — уникальная перестановка длины n",
    cardinalityFormula: "|Ω| = n! / (k₁! · k₂! · … · kₘ!)",
    exampleJson: JSON.stringify(
      {
        type: "PermutationWithRepetitionSet",
        element: { type: "EnumerationList", values: [1, 1, 2, 2] },
      },
      null,
      2,
    ),
  },
  {
    type: "DistinctSet",
    title: "Фактор-множество по группе подстановок",
    summary:
      "Оставляет по одному представителю от каждой орбиты эквивалентности кортежей из element относительно группы перестановок, порождённой базисом substitutions (задачи на ожерелья, раскраски граней куба).",
    params: [
      { name: "element", desc: "Исходное множество кортежей длины d." },
      {
        name: "substitutions?",
        desc: "Массив базисных 1-based подстановок длины d (например: [[2, 3, 4, 1]] для циклического сдвига).",
      },
    ],
    itemFormat: "T[] — канонический представитель класса эквивалентности",
    cardinalityFormula: "|Ω| = |X / G| (по лемме Бёрнсайда)",
    exampleJson: JSON.stringify(
      {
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
    title: "Операторы сравнения и чётность",
    items: [
      {
        type: "Equals / NotEquals",
        signature: "Equals(left, right) | NotEquals(left, right) → boolean",
        description:
          "Глубокое сравнение значений (включая поэлементное сравнение кортежей и чисел).",
      },
      {
        type: "Greater / Less / GreaterOrEqual / LessOrEqual",
        signature: "Greater(left, right) | Less | GreaterOrEqual | LessOrEqual → boolean",
        description: "Числовые сравнения (>, <, ≥, ≤). Булевы значения приводятся к 1 / 0.",
      },
      {
        type: "Even / Odd",
        signature: "Even(target?) | Odd(target?) → boolean",
        description:
          "Проверяет чётность (x % 2 === 0) или нечётность (|x % 2| === 1). Если target не указан, проверяется переменная item.",
      },
    ],
  },
  {
    groupId: "quantifiers",
    title: "Кванторы и частотный анализ",
    items: [
      {
        type: "Count",
        signature: "Count(var, range: { start, end, step? }, body) → number",
        description:
          "Пробегает целочисленной переменной var отрезок [start..end] включительно с шагом step (по умолчанию 1) и возвращает количество итераций, на которых body вернул true.",
        pitfall:
          "Диапазон range задаётся включительно [start..end], а индексация массивов в GetItem идёт с 0! Для массива из k элементов используйте range: { start: 0, end: k - 1 }.",
      },
      {
        type: "Every",
        signature: "Every(var, range: { start, end, step? }, body) → boolean",
        description:
          "Квантор всеобщности (∀). Возвращает true, если body истинно для всех значений var ∈ [start..end].",
      },
      {
        type: "Exists",
        signature: "Exists(var, range: { start, end, step? }, body) → boolean",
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
    title: "Агрегаторы и операции над кортежами",
    items: [
      {
        type: "Like",
        signature: "Like(left: AstNode, right: AstNode) → boolean",
        description:
          "Сравнивает два кортежа/массива как мультимножества: сортирует оба и проверяет поэлементное равенство (игнорирует порядок элементов).",
      },
      {
        type: "ToDigit",
        signature: "ToDigit(target: AstNode | string) → number",
        description:
          "Склеивает массив цифр в десятичное число (например, [1, 2, 3] → 123). Используется в задачах на составление чисел из цифр.",
      },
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
        signature: "Add(left, right, args?) | Sub(left, right, args?) | Mul(left, right) → number",
        description:
          "Сложение, вычитание и умножение чисел. Поддерживают массив args для нескольких операндов.",
      },
      {
        type: "Negate",
        signature: "Negate(value: AstNode) → number",
        description: "Унарный минус (−value).",
      },
      {
        type: "Div / Mod",
        signature: "Div(left, right) | Mod(left, right) → number",
        description:
          "Целочисленное деление (Math.trunc(a / b)) и остаток от деления (a % b). В Mod при делителе 0 возвращается Integer.MAX_VALUE (2147483647), как в оригинальном движке.",
        pitfall: "Деление на 0 в узле Div вызывает AstEvaluationError.",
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
    title: "Доступ к данным, комментарии и опции задачи",
    items: [
      {
        type: "Var",
        signature: "Var(name: string) → EvalValue",
        description:
          'Читает переменную из окружения. Корневой исход всегда доступен под именем "item", а внутри циклов добавляется переменная итерации (например, "i").',
      },
      {
        type: "Const",
        signature: "Const(value: number | boolean | string | unknown[]) → EvalValue",
        description: "Литеральная константа (число, булево значение, строка или массив).",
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
      {
        type: "comment / verifierOptions",
        signature: "comment?: string | verifierOptions?: { mode?, normalize?, indexingElement? }",
        description:
          "Любой узел SetNode или AstNode поддерживает поле comment для пояснения в дереве. В корне TaskAst можно задать verifierOptions.normalize (делитель вероятности для точной дроби) и mode ('count' | 'list' | 'index' | 'answer').",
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
      comment: "Ровно 2 элемента равны 6",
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
    id: "like-multiset",
    title: "Набор совпадает с эталонным мультимножеством (без учёта порядка)",
    badge: "Like",
    description:
      "Проверяет, что кортеж item состоит из тех же элементов, что и [1, 2, 2, 5], независимо от их порядка.",
    expectedSourceSet: "DecartSet / PermutationWithRepetitionSet длины 4",
    ast: {
      type: "Like",
      comment: "Совпадение как мультимножества с {1, 2, 2, 5}",
      left: { type: "Var", name: "item" },
      right: { type: "Const", value: [1, 2, 2, 5] },
    },
  },
  {
    id: "todigit-divisible",
    title: "Число из цифр делится на 15 (ToDigit + Mod)",
    badge: "ToDigit + Mod",
    description:
      "Склеивает массив цифр item (например, [3, 1, 5] → 315) и проверяет, что полученное десятичное число делится на 15 без остатка.",
    expectedSourceSet: "PermutationSet / DecartSet из цифр",
    ast: {
      type: "Equals",
      comment: "Составленное число кратно 15",
      left: {
        type: "Mod",
        left: {
          type: "ToDigit",
          target: { type: "Var", name: "item" },
        },
        right: { type: "Const", value: 15 },
      },
      right: { type: "Const", value: 0 },
    },
  },
  {
    id: "card-deck-2d",
    title: "Двумерный DecartSet: «карта = [номинал, масть]»",
    badge: "Вложенный GetItem",
    description:
      "Для руки из 5 карт (CombinationSet length=5 из DecartSet [номинал 6..14, масть 1..4]) проверяет, что в руке ровно 2 туза (номинал = 14).",
    expectedSourceSet: "CombinationSet(5) из DecartSet([6..14], [1..4])",
    ast: {
      type: "Equals",
      comment: "В руке ровно 2 туза",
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
      "Для 5 карт (CombinationSet length=5 из [номинал, масть]) вычисляет частоты по оси 0 (номиналы) и проверяет, что максимальная частота равна 3, а предпоследняя — 2.",
    expectedSourceSet: "CombinationSet(5) из DecartSet([6..14], [1..4])",
    ast: {
      type: "And",
      comment: "Комбинация Фулл-хаус (тройка + пара)",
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

export interface NodeDocSummary {
  kind: "set" | "ast";
  type: string;
  title: string;
  signature?: string;
  desc: string;
  extra?: string;
}

const DOC_BY_TYPE = new Map<string, NodeDocSummary>();

for (const s of SET_DOCS) {
  DOC_BY_TYPE.set(s.type, {
    kind: "set",
    type: s.type,
    title: s.title,
    signature: s.cardinalityFormula,
    desc: s.summary,
    extra: `Формат item: ${s.itemFormat}`,
  });
}

for (const grp of AST_DOC_GROUPS) {
  for (const item of grp.items) {
    for (const rawName of item.type.split("/")) {
      const clean = rawName.trim();
      DOC_BY_TYPE.set(clean, {
        kind: "ast",
        type: clean,
        title: clean,
        signature: item.signature,
        desc: item.description,
        extra: item.pitfall ? `Важно: ${item.pitfall}` : undefined,
      });
    }
  }
}

export function getNodeDoc(type: string): NodeDocSummary | undefined {
  return DOC_BY_TYPE.get(type);
}
