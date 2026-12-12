import type { TaskAst } from "./types";

export const DEFAULT_COMB_TASKS: TaskAst[] = [
  {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    metadata: {
      name: "Задача 1-3. Всего по две.",
      desc: 'Из колоды в 36 карт вытаскивают случайным образом 6 карт. Подсчитайте количество наборов, в которых "всего" по два: два туза, два короля, две дамы, две бубны, две трефы, две пики.',
      category: "Сочетания",
    },
    systemInfo: { isBuiltIn: true, sourceFormat: "native-json" },
    sourceSet: {
      type: "CombinationSet",
      length: 6,
      element: {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 5, end: 13 },
          { type: "NumericSet", start: 1, end: 4 },
        ],
      },
    },
    verifier: {
      type: "And",
      conditions: [
        ...[13, 12, 11].map((rank) => ({
          type: "Equals" as const,
          left: {
            type: "Count" as const,
            var: "i",
            range: { start: 1, end: 6 },
            body: {
              type: "Equals" as const,
              left: {
                type: "GetItem" as const,
                target: {
                  type: "GetItem" as const,
                  target: { type: "Var" as const, name: "item" },
                  index: {
                    type: "Sub" as const,
                    left: { type: "Var" as const, name: "i" },
                    right: { type: "Const" as const, value: 1 },
                  },
                },
                index: { type: "Const" as const, value: 0 },
              },
              right: { type: "Const" as const, value: rank },
            },
          },
          right: { type: "Const" as const, value: 2 },
        })),
        ...[1, 4, 3].map((suit) => ({
          type: "Equals" as const,
          left: {
            type: "Count" as const,
            var: "i",
            range: { start: 1, end: 6 },
            body: {
              type: "Equals" as const,
              left: {
                type: "GetItem" as const,
                target: {
                  type: "GetItem" as const,
                  target: { type: "Var" as const, name: "item" },
                  index: {
                    type: "Sub" as const,
                    left: { type: "Var" as const, name: "i" },
                    right: { type: "Const" as const, value: 1 },
                  },
                },
                index: { type: "Const" as const, value: 1 },
              },
              right: { type: "Const" as const, value: suit },
            },
          },
          right: { type: "Const" as const, value: 2 },
        })),
      ],
    },
  },
  {
    id: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
    metadata: {
      name: "Задача 1-2. Десяток и чёрных больше половины.",
      desc: "Из колоды в 36 карт вытаскивают случайным образом 5 карт. Подсчитайте количество наборов, в которых как количество десяток, так и количество черных карт больше половины.",
      category: "Сочетания",
    },
    systemInfo: { isBuiltIn: true, sourceFormat: "native-json" },
    sourceSet: {
      type: "CombinationSet",
      length: 5,
      element: {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 5, end: 13 },
          { type: "NumericSet", start: 1, end: 4 },
        ],
      },
    },
    verifier: {
      type: "And",
      conditions: [
        {
          type: "Greater",
          left: {
            type: "Count",
            var: "i",
            range: { start: 1, end: 5 },
            body: {
              type: "Equals",
              left: {
                type: "GetItem",
                target: {
                  type: "GetItem",
                  target: { type: "Var", name: "item" },
                  index: {
                    type: "Sub",
                    left: { type: "Var", name: "i" },
                    right: { type: "Const", value: 1 },
                  },
                },
                index: { type: "Const", value: 0 },
              },
              right: { type: "Const", value: 9 },
            },
          },
          right: { type: "Const", value: 2 },
        },
        {
          type: "Greater",
          left: {
            type: "Count",
            var: "i",
            range: { start: 1, end: 5 },
            body: {
              type: "Or",
              conditions: [3, 4].map((suit) => ({
                type: "Equals" as const,
                left: {
                  type: "GetItem" as const,
                  target: {
                    type: "GetItem" as const,
                    target: { type: "Var" as const, name: "item" },
                    index: {
                      type: "Sub" as const,
                      left: { type: "Var" as const, name: "i" },
                      right: { type: "Const" as const, value: 1 },
                    },
                  },
                  index: { type: "Const" as const, value: 1 },
                },
                right: { type: "Const" as const, value: suit },
              })),
            },
          },
          right: { type: "Const", value: 2 },
        },
      ],
    },
  },
  {
    id: "d41d8cd9-8f00-4b20-a980-0998ecf8427e",
    metadata: {
      name: "Задача 6-2. Красных больше половины.",
      desc: "Из колоды в 36 карт вытаскивают случайным образом 5 карт. Подсчитайте количество наборов, в которых количество карт красных мастей (бубен и червей) больше половины.",
      category: "Сочетания",
    },
    systemInfo: { isBuiltIn: true, sourceFormat: "native-json" },
    sourceSet: {
      type: "CombinationSet",
      length: 5,
      element: {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 5, end: 13 },
          { type: "NumericSet", start: 1, end: 4 },
        ],
      },
    },
    verifier: {
      type: "Greater",
      left: {
        type: "Count",
        var: "i",
        range: { start: 1, end: 5 },
        body: {
          type: "Or",
          conditions: [1, 2].map((suit) => ({
            type: "Equals" as const,
            left: {
              type: "GetItem" as const,
              target: {
                type: "GetItem" as const,
                target: { type: "Var" as const, name: "item" },
                index: {
                  type: "Sub" as const,
                  left: { type: "Var" as const, name: "i" },
                  right: { type: "Const" as const, value: 1 },
                },
              },
              index: { type: "Const" as const, value: 1 },
            },
            right: { type: "Const" as const, value: suit },
          })),
        },
      },
      right: { type: "Const", value: 2 },
    },
  },
  {
    id: "c923ge57-1685-4c89-bafb-ff5af830be8a",
    metadata: {
      name: "Задача 5-1. Три бубны, остальные чёрные.",
      desc: 'Из колоды в 36 карт вытаскивают случайным образом 5 карт. Подсчитайте количество наборов, в которых три карты бубновой масти, а остальные "чёрные" (пиковой или трефовой масти).',
      category: "Сочетания",
    },
    systemInfo: { isBuiltIn: true, sourceFormat: "native-json" },
    sourceSet: {
      type: "CombinationSet",
      length: 5,
      element: {
        type: "DecartSet",
        dimensions: [
          { type: "NumericSet", start: 5, end: 13 },
          { type: "NumericSet", start: 1, end: 4 },
        ],
      },
    },
    verifier: {
      type: "And",
      conditions: [
        {
          type: "Equals",
          left: {
            type: "Count",
            var: "i",
            range: { start: 1, end: 5 },
            body: {
              type: "Equals",
              left: {
                type: "GetItem",
                target: {
                  type: "GetItem",
                  target: { type: "Var", name: "item" },
                  index: {
                    type: "Sub",
                    left: { type: "Var", name: "i" },
                    right: { type: "Const", value: 1 },
                  },
                },
                index: { type: "Const", value: 1 },
              },
              right: { type: "Const", value: 1 },
            },
          },
          right: { type: "Const", value: 3 },
        },
        {
          type: "Equals",
          left: {
            type: "Count",
            var: "i",
            range: { start: 1, end: 5 },
            body: {
              type: "Or",
              conditions: [3, 4].map((suit) => ({
                type: "Equals" as const,
                left: {
                  type: "GetItem" as const,
                  target: {
                    type: "GetItem" as const,
                    target: { type: "Var" as const, name: "item" },
                    index: {
                      type: "Sub" as const,
                      left: { type: "Var" as const, name: "i" },
                      right: { type: "Const" as const, value: 1 },
                    },
                  },
                  index: { type: "Const" as const, value: 1 },
                },
                right: { type: "Const" as const, value: suit },
              })),
            },
          },
          right: { type: "Const", value: 2 },
        },
      ],
    },
  },
];
