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
  { id: "quickstart", label: "Как это работает", shortLabel: "Суть" },
  { id: "sets", label: "Множества (sourceSet)", shortLabel: "Множества" },
  { id: "ast", label: "Узлы AST (функции)", shortLabel: "Узлы AST" },
  { id: "recipes", label: "Готовые примеры", shortLabel: "Примеры" },
  { id: "shortcuts", label: "Горячие клавиши", shortLabel: "Клавиши" },
];

export const SET_DOCS: SetDocItem[] = [
  {
    type: "NumericSet",
    title: "Числовой отрезок",
    summary: "Множество целых чисел от start до end включительно: {start, start+1, ..., end}.",
    params: [
      { name: "start", desc: "Левая граница (number)." },
      { name: "end", desc: "Правая граница (number)." },
    ],
    itemFormat: "number. Для start=1, end=6: 1, 2, 3, 4, 5, 6.",
    cardinalityFormula: "max(0, end − start + 1)",
    exampleJson: JSON.stringify({ type: "NumericSet", start: 1, end: 6 }, null, 2),
  },
  {
    type: "EnumerationList",
    title: "Явное перечисление элементов",
    summary: "Конечное множество (или мультимножество), заданное списком конкретных значений.",
    params: [
      {
        name: "values",
        desc: "Массив элементов: числа, строки или кортежи (например, [[0, 0]]).",
      },
    ],
    itemFormat: "Один элемент из массива values.",
    cardinalityFormula: "values.length",
    exampleJson: JSON.stringify({ type: "EnumerationList", values: [2, 3, 5, 7] }, null, 2),
  },
  {
    type: "DecartSet",
    title: "Декартово произведение",
    summary: "Множество всех упорядоченных кортежей (x₁, x₂, ..., xₘ), где xᵢ ∈ dimensions[i].",
    params: [
      {
        name: "dimensions",
        desc: "Массив множеств SetNode[]. Число осей m определяет длину кортежа.",
      },
    ],
    itemFormat: "Массив длины m. Для двух кубиков: [1, 1], [1, 2], ..., [6, 6].",
    cardinalityFormula: "|A₁| · |A₂| · ... · |Aₘ|",
    exampleJson: JSON.stringify(
      {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 1, end: 6 },
          { type: "NumericSet", start: 1, end: 6 },
        ],
      },
      null,
      2,
    ),
  },
  {
    type: "CombinationSet",
    title: "Сочетания без повторений",
    summary:
      "Все неупорядоченные подмножества фиксированного размера k из множества element. Порядок элементов не учитывается: {1, 2} и {2, 1} — один исход.",
    params: [
      { name: "length", desc: "Размер выборки k (целое число ≥ 0)." },
      { name: "element", desc: "Исходное множество мощности n." },
    ],
    itemFormat: "Массив длины k без повторов.",
    cardinalityFormula: "C(n, k) = n! / (k! · (n − k)!)",
    exampleJson: JSON.stringify(
      {
        type: "CombinationSet",
        length: 5,
        element: { type: "NumericSet", start: 1, end: 36 },
      },
      null,
      2,
    ),
  },
  {
    type: "PermutationSet",
    title: "Размещения и перестановки без повторений",
    summary:
      "Все упорядоченные выборки длины k из множества element. Порядок учитывается: [1, 2] и [2, 1] — разные исходы. Если length не задан, генерируются полные перестановки (k = n).",
    params: [
      { name: "length?", desc: "Длина размещения k (опционально; по умолчанию k = n)." },
      { name: "element", desc: "Исходное множество мощности n." },
    ],
    itemFormat: "Упорядоченный массив длины k (или n).",
    cardinalityFormula: "A(n, k) = n! / (n − k)!  (при k = n: n!)",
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
    title: "Перестановки с повторениями (мультимножества)",
    summary:
      "Все различные упорядоченные перестановки элементов мультимножества element. Одинаковые перестановки, возникающие из-за повторов элементов (как две «А» в слове «МАМА»), дедуплицируются.",
    params: [
      {
        name: "element",
        desc: "Базовое мультимножество (обычно EnumerationList с повторяющимися значениями).",
      },
    ],
    itemFormat: "Уникальный упорядоченный массив длины n.",
    cardinalityFormula: "n! / (k₁! · k₂! · ... · kₘ!), где kᵢ — кратность i-го элемента",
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
    type: "UnionSet",
    title: "Объединение множеств (∪)",
    summary:
      "Теоретико-множественное объединение S₁ ∪ S₂ ∪ ... ∪ Sₘ с автоматическим удалением дубликатов.",
    params: [{ name: "sets", desc: "Массив объединяемых множеств SetNode[]." }],
    itemFormat: "Уникальные элементы из любого входящего множества.",
    cardinalityFormula: "|S₁ ∪ S₂ ∪ ... ∪ Sₘ|",
    exampleJson: JSON.stringify(
      {
        type: "UnionSet",
        sets: [
          { type: "NumericSet", start: 1, end: 3 },
          { type: "EnumerationList", values: [0] },
        ],
      },
      null,
      2,
    ),
  },
  {
    type: "SubSet",
    title: "Подмножества (часть булеана)",
    summary:
      "Все подмножества базового множества element, размер которых лежит в отрезке [min_length..max_length]. При min_length=0 и max_length=n даёт полный булеан 2^X.",
    params: [
      { name: "min_length?", desc: "Минимальная мощность подмножества (по умолчанию 0)." },
      { name: "max_length?", desc: "Максимальная мощность подмножества (по умолчанию n)." },
      { name: "element", desc: "Исходное множество мощности n." },
    ],
    itemFormat: "Массив переменной длины: от [] до всего множества (в заданных границах).",
    cardinalityFormula: "Σ C(n, k) для k ∈ [min_length..max_length]",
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
    type: "DistinctSet",
    title: "Фактор-множество по группе подстановок",
    summary:
      "Оставляет по одному представителю от каждой орбиты (класса эквивалентности) кортежей из element относительно группы перестановок, порождённой базисом substitutions. Используется в задачах с симметрией (ожерелья, раскраски граней куба): например, сдвиг [2, 3, 4, 1] означает «на 1-ю позицию встаёт 2-я, на 2-ю — 3-я, на 3-ю — 4-я, на 4-ю — 1-я». Для него кортежи [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0] и [0, 0, 0, 1] считаются одним исходом.",
    params: [
      { name: "element", desc: "Исходное множество кортежей фиксированной длины d." },
      {
        name: "substitutions?",
        desc: "Базис 1-based подстановок длины d. Если не указан — просто удаляются одинаковые кортежи.",
      },
    ],
    itemFormat: "Один канонический кортеж от каждого класса эквивалентности.",
    cardinalityFormula: "|X / G| (число орбит по лемме Бёрнсайда)",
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
];

export const AST_DOC_GROUPS: AstDocGroup[] = [
  {
    groupId: "access",
    title: "Переменные, константы и индексация",
    items: [
      {
        type: "Var",
        signature: "Var(name: string) → any",
        description:
          'Читает значение переменной из текущего окружения. Текущий элемент из sourceSet всегда доступен под именем "item". Внутри циклов (Count, Every, Exists) в окружение добавляется переменная цикла (например, "i").',
      },
      {
        type: "Const",
        signature: "Const(value: number | boolean | string | any[]) → any",
        description: "Возвращает литеральное значение без вычислений.",
      },
      {
        type: "GetItem",
        signature: "GetItem(target: array, index: number) → any",
        description:
          "Возвращает элемент массива target по 0-based индексу index (эквивалент target[index]). Отрицательный индекс нормализуется по модулю длины (-1 — последний элемент).",
      },
      {
        type: "GetPath",
        signature: "GetPath(target: string, path: Array<number | string>) → any",
        description:
          "Последовательная индексация от переменной target. Например, GetPath('item', [0, 1]) эквивалентно item[0][1].",
      },
    ],
  },
  {
    groupId: "logic",
    title: "Логические операции",
    items: [
      {
        type: "And",
        signature: "And(conditions: boolean[]) → boolean",
        description: "Конъюнкция (логическое И). Возвращает true, если все аргументы истинны.",
      },
      {
        type: "Or",
        signature: "Or(conditions: boolean[]) → boolean",
        description:
          "Дизъюнкция (логическое ИЛИ). Возвращает true, если хотя бы один аргумент истинен.",
      },
      {
        type: "Not",
        signature: "Not(condition: boolean) → boolean",
        description: "Отрицание (логическое НЕ). Возвращает противоположное булево значение.",
      },
      {
        type: "Implies",
        signature: "Implies(left: boolean, right: boolean) → boolean",
        description:
          "Импликация (left → right). Ложна только в одном случае: left = true и right = false.",
      },
    ],
  },
  {
    groupId: "compare",
    title: "Сравнения и чётность",
    items: [
      {
        type: "Equals / NotEquals",
        signature: "Equals(left: any, right: any) → boolean",
        description:
          "Глубокое сравнение значений на равенство / неравенство (работает для чисел, булевых значений и массивов).",
      },
      {
        type: "Greater / Less / GreaterOrEqual / LessOrEqual",
        signature: "Op(left: number, right: number) → boolean",
        description: "Числовые отношения: >, <, ≥, ≤.",
      },
      {
        type: "Even / Odd",
        signature: "Even(target?: number) → boolean  |  Odd(target?: number) → boolean",
        description:
          "Проверка чётности (x % 2 === 0) или нечётности (|x % 2| === 1). Если target не передан, проверяется переменная item.",
      },
    ],
  },
  {
    groupId: "quantifiers",
    title: "Кванторы и подсчёт",
    items: [
      {
        type: "Count",
        signature: "Count(var: string, range: { start, end, step? }, body: boolean) → number",
        description:
          "Пробегает переменной var отрезок [start..end] включительно с шагом step (по умолчанию 1) и возвращает число итераций, на которых body вернул true.",
        pitfall: "Индексация массивов в GetItem начинается с 0: для длины k ставьте [0..k−1].",
      },
      {
        type: "Every",
        signature: "Every(var: string, range: { start, end, step? }, body: boolean) → boolean",
        description:
          "Квантор всеобщности (∀). Возвращает true, если body истинно для каждого значения var в диапазоне.",
      },
      {
        type: "Exists",
        signature: "Exists(var: string, range: { start, end, step? }, body: boolean) → boolean",
        description:
          "Квантор существования (∃). Возвращает true, если body истинно хотя бы для одного значения var в диапазоне.",
      },
    ],
  },
  {
    groupId: "aggregates",
    title: "Операции над массивами и кортежами",
    items: [
      {
        type: "ValueFrequencies",
        signature: "ValueFrequencies(target: array, axis?: number) → number[]",
        description:
          "Считает кратности (частоты) уникальных элементов в массиве target (если указан axis — берёт элемент по этому индексу из каждого подмассива). Затем дополняет список нулями до длины target и сортирует по возрастанию. Пример: для 5 карт с номиналами [14, 14, 14, 9, 0] и axis=0 уникальные частоты {3, 1, 1} → добиваются нулями до длины 5 → [0, 0, 1, 1, 3].",
        pitfall:
          "Максимальная частота всегда находится в последнем элементе: для массива длины N это индекс N − 1.",
      },
      {
        type: "AllUnique",
        signature: "AllUnique(target: array) → boolean",
        description: "Возвращает true, если все элементы массива попарно различны.",
      },
      {
        type: "Like",
        signature: "Like(left: array, right: array) → boolean",
        description:
          "Равенство мультимножеств: сортирует оба массива и сравнивает их поэлементно (порядок элементов не важен).",
      },
      {
        type: "ToDigit",
        signature: "ToDigit(target: number[]) → number",
        description:
          "Преобразует массив цифр в десятичное число: [3, 1, 5] → 315 (удобно для проверки делимости через Mod).",
      },
      {
        type: "Sum / Min / Max",
        signature: "Fn(target: number[]) → number",
        description: "Возвращает сумму, минимум или максимум элементов числового массива.",
      },
    ],
  },
  {
    groupId: "math",
    title: "Арифметические операции",
    items: [
      {
        type: "Add / Sub / Mul",
        signature: "Op(left: number, right: number, args?: number[]) → number",
        description:
          "Сложение (+), вычитание (−) и умножение (×). Для Add/Sub доступен массив args.",
      },
      {
        type: "Div / Mod",
        signature: "Op(left: number, right: number) → number",
        description:
          "Целочисленное деление (Math.trunc(a / b)) и остаток от деления (a % b). При right = 0 узел Mod возвращает 2147483647 (Integer.MAX_VALUE).",
        pitfall: "Деление на 0 в Div вызывает ошибку вычисления.",
      },
      {
        type: "Negate / Abs",
        signature: "Fn(value: number) → number",
        description: "Унарный минус (−x) и абсолютная величина (|x|).",
      },
    ],
  },
];

export const AST_RECIPES: AstRecipeItem[] = [
  {
    id: "count-equals-x",
    title: "Ровно 2 элемента равны 6",
    badge: "Count",
    description: "Пробегает позиции 0..4 и считает, сколько раз встретилось значение 6.",
    expectedSourceSet: "Любой набор длины 5",
    ast: {
      type: "Equals",
      comment: "Ровно две шестёрки",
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
    id: "card-deck-2d",
    title: "Карты: ровно 2 туза в руке",
    badge: "2D-индекс",
    description: "Для пары [номинал, масть] достаёт item[i][0] и сравнивает с 14 (туз).",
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
    title: "Покер: фулл-хаус (3 + 2 одинаковых)",
    badge: "ValueFrequencies",
    description:
      "Для фулл-хауса из 5 карт ValueFrequencies(item, axis=0) возвращает [0, 0, 0, 2, 3].",
    expectedSourceSet: "CombinationSet(5) из DecartSet([6..14], [1..4])",
    ast: {
      type: "And",
      comment: "Фулл-хаус: 3 одного номинала + 2 другого",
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
  {
    id: "todigit-divisible",
    title: "Число из цифр делится на 15",
    badge: "ToDigit + Mod",
    description: "Склеивает цифры item ([3, 1, 5] → 315) и проверяет делимость на 15.",
    expectedSourceSet: "PermutationSet / DecartSet из цифр",
    ast: {
      type: "Equals",
      comment: "Число делится на 15",
      left: {
        type: "Mod",
        left: { type: "ToDigit", target: { type: "Var", name: "item" } },
        right: { type: "Const", value: 15 },
      },
      right: { type: "Const", value: 0 },
    },
  },
  {
    id: "like-multiset",
    title: "Совпадение как мультимножеств",
    badge: "Like",
    description: "Проверяет равенство наборов с точностью до перестановки элементов.",
    expectedSourceSet: "DecartSet длины 4",
    ast: {
      type: "Like",
      comment: "Совпадает с {1, 2, 2, 5}",
      left: { type: "Var", name: "item" },
      right: { type: "Const", value: [1, 2, 2, 5] },
    },
  },
];

export const SHORTCUT_DOCS: ShortcutDocItem[] = [
  {
    keys: ["F1", "?"],
    action: "Открыть или закрыть эту справку",
    context: "Везде в конструкторе",
  },
  {
    keys: ["ПКМ"],
    action: "Меню узла: добавить ветку, обернуть в Not/And/Or, удалить",
    context: "Дерево",
  },
  {
    keys: ["Ctrl + Click", "Shift + Click"],
    action: "Выбрать несколько узлов",
    context: "Дерево",
  },
  {
    keys: ["↑", "↓", "←", "→"],
    action: "Навигация по дереву, сворачивание и разворачивание",
    context: "Дерево",
  },
  {
    keys: ["Ctrl + C", "Ctrl + V"],
    action: "Копировать и вставить узел",
    context: "Дерево",
  },
  {
    keys: ["Ctrl + D"],
    action: "Дублировать ветку в списке",
    context: "Дерево",
  },
  {
    keys: ["Del", "Backspace"],
    action: "Удалить ветку из списка или сбросить узел",
    context: "Дерево",
  },
  {
    keys: ["Ctrl + Z", "Ctrl + Shift + Z"],
    action: "Отмена и повтор изменений",
    context: "Дерево",
  },
  {
    keys: ["Ctrl + A", "Esc"],
    action: "Выделить всё / снять выделение",
    context: "Дерево",
  },
  {
    keys: ["Ctrl + Enter"],
    action: "Сохранить задачу в базу",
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
    extra: `Элемент item: ${s.itemFormat}`,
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
