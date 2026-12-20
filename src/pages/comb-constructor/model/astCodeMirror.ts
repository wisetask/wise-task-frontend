import {
  autocompletion,
  snippetCompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { json } from "@codemirror/lang-json";
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  syntaxHighlighting,
} from "@codemirror/language";
import { linter, lintGutter, lintKeymap } from "@codemirror/lint";
import { Compartment, EditorState } from "@codemirror/state";
import {
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  hoverTooltip,
  keymap,
  lineNumbers,
  type Tooltip,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { lintTaskAstJson } from "./astLinter";
import { AST_DOC_GROUPS, SET_DOCS } from "./helpDocs";

const DOC_BY_TYPE = new Map<
  string,
  { kind: "set" | "ast"; title: string; signature?: string; desc: string; extra?: string }
>();

for (const s of SET_DOCS) {
  DOC_BY_TYPE.set(s.type, {
    kind: "set",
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
        title: clean,
        signature: item.signature,
        desc: item.description,
        extra: item.pitfall ? `Важно: ${item.pitfall}` : undefined,
      });
    }
  }
}

export const AST_SNIPPET_TEMPLATES: Record<string, string> = {
  count: `{
  "type": "Count",
  "var": "i",
  "range": { "start": 0, "end": 4 },
  "body": {
    "type": "Equals",
    "left": {
      "type": "GetItem",
      "target": { "type": "Var", "name": "item" },
      "index": { "type": "Var", "name": "i" }
    },
    "right": { "type": "Const", "value": 1 }
  }
}`,
  like: `{
  "type": "Like",
  "left": { "type": "Var", "name": "item" },
  "right": { "type": "Const", "value": [1, 2, 2, 5] }
}`,
  todigit: `{
  "type": "Equals",
  "left": {
    "type": "Mod",
    "left": { "type": "ToDigit", "target": { "type": "Var", "name": "item" } },
    "right": { "type": "Const", "value": 15 }
  },
  "right": { "type": "Const", "value": 0 }
}`,
  permRep: `{
  "type": "PermutationWithRepetitionSet",
  "element": {
    "type": "EnumerationList",
    "values": [1, 1, 2, 2]
  }
}`,
  distinct: `{
  "type": "DistinctSet",
  "element": {
    "type": "DecartSet",
    "dimensions": [
      { "type": "NumericSet", "start": 0, "end": 1 },
      { "type": "NumericSet", "start": 0, "end": 1 },
      { "type": "NumericSet", "start": 0, "end": 1 },
      { "type": "NumericSet", "start": 0, "end": 1 }
    ]
  },
  "substitutions": [[2, 3, 4, 1]]
}`,
  card2d: `{
  "type": "Equals",
  "left": {
    "type": "Count",
    "var": "i",
    "range": { "start": 0, "end": 4 },
    "body": {
      "type": "Equals",
      "left": {
        "type": "GetItem",
        "target": {
          "type": "GetItem",
          "target": { "type": "Var", "name": "item" },
          "index": { "type": "Var", "name": "i" }
        },
        "index": { "type": "Const", "value": 0 }
      },
      "right": { "type": "Const", "value": 14 }
    }
  },
  "right": { "type": "Const", "value": 2 }
}`,
  freq: `{
  "type": "Equals",
  "left": {
    "type": "GetItem",
    "target": {
      "type": "ValueFrequencies",
      "target": { "type": "Var", "name": "item" },
      "axis": 0
    },
    "index": { "type": "Const", "value": 4 }
  },
  "right": { "type": "Const", "value": 3 }
}`,
  every: `{
  "type": "Every",
  "var": "i",
  "range": { "start": 0, "end": 4 },
  "body": {
    "type": "NotEquals",
    "left": {
      "type": "GetItem",
      "target": { "type": "Var", "name": "item" },
      "index": { "type": "Var", "name": "i" }
    },
    "right": { "type": "Const", "value": 0 }
  }
}`,
  and: `{
  "type": "And",
  "conditions": [
    {
      "type": "Equals",
      "left": { "type": "Var", "name": "item" },
      "right": { "type": "Const", "value": 1 }
    }
  ]
}`,
  unique: `{
  "type": "AllUnique",
  "target": { "type": "Var", "name": "item" }
}`,
  combSet: `{
  "type": "CombinationSet",
  "length": 5,
  "element": {
    "type": "NumericSet",
    "start": 1,
    "end": 36
  }
}`,
  decartSet: `{
  "type": "DecartSet",
  "dimensions": [
    { "type": "NumericSet", "start": 1, "end": 6 },
    { "type": "NumericSet", "start": 1, "end": 6 }
  ]
}`,
};

const AST_SNIPPETS: Completion[] = [
  snippetCompletion(
    `{
  "type": "Count",
  "var": "\${1:i}",
  "range": { "start": \${2:0}, "end": \${3:4} },
  "body": {
    "type": "Equals",
    "left": {
      "type": "GetItem",
      "target": { "type": "Var", "name": "item" },
      "index": { "type": "Var", "name": "\${1:i}" }
    },
    "right": { "type": "Const", "value": \${4:1} }
  }
}`,
    {
      label: "snippet: Count (подсчёт элементов = X)",
      detail: "AST шаблон",
      info: "Считает, сколько элементов массива item[0..end] равны константе.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "Equals",
  "left": {
    "type": "Count",
    "var": "i",
    "range": { "start": 0, "end": \${1:4} },
    "body": {
      "type": "Equals",
      "left": {
        "type": "GetItem",
        "target": {
          "type": "GetItem",
          "target": { "type": "Var", "name": "item" },
          "index": { "type": "Var", "name": "i" }
        },
        "index": { "type": "Const", "value": \${2:0} }
      },
      "right": { "type": "Const", "value": \${3:14} }
    }
  },
  "right": { "type": "Const", "value": \${4:2} }
}`,
    {
      label: "snippet: Карты 2D (номинал/масть по оси)",
      detail: "AST шаблон",
      info: "Двумерный доступ item[i][axis] для колоды карт или кортежей.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "Equals",
  "left": {
    "type": "GetItem",
    "target": {
      "type": "ValueFrequencies",
      "target": { "type": "Var", "name": "item" },
      "axis": \${1:0}
    },
    "index": { "type": "Const", "value": \${2:4} }
  },
  "right": { "type": "Const", "value": \${3:3} }
}`,
    {
      label: "snippet: ValueFrequencies (частота повторений)",
      detail: "AST шаблон",
      info: "Проверяет максимальную частоту одинаковых значений по оси.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "Every",
  "var": "\${1:i}",
  "range": { "start": \${2:0}, "end": \${3:4} },
  "body": {
    "type": "\${4:NotEquals}",
    "left": {
      "type": "GetItem",
      "target": { "type": "Var", "name": "item" },
      "index": { "type": "Var", "name": "\${1:i}" }
    },
    "right": { "type": "Const", "value": \${5:0} }
  }
}`,
    {
      label: "snippet: Every (квантор ∀ для всех)",
      detail: "AST шаблон",
      info: "Проверяет выполнение условия для всех элементов диапазона.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "And",
  "conditions": [
    \${1},
    \${2}
  ]
}`,
    {
      label: "snippet: And (логическое И)",
      detail: "AST шаблон",
      info: "Объединяет несколько условий через логическое И.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "AllUnique",
  "target": { "type": "Var", "name": "item" }
}`,
    {
      label: "snippet: AllUnique (все элементы различны)",
      detail: "AST шаблон",
      info: "Проверяет отсутствие дубликатов в массиве item.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "CombinationSet",
  "length": \${1:5},
  "element": {
    "type": "NumericSet",
    "start": \${2:1},
    "end": \${3:36}
  }
}`,
    {
      label: "snippet: CombinationSet C(n, k)",
      detail: "SetNode шаблон",
      info: "Неупорядоченные выборки без повторений длины k.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "DecartSet",
  "dimensions": [
    { "type": "NumericSet", "start": \${1:1}, "end": \${2:6} },
    { "type": "NumericSet", "start": \${3:1}, "end": \${4:6} }
  ]
}`,
    {
      label: "snippet: DecartSet (декартово произведение)",
      detail: "SetNode шаблон",
      info: "Кортежи из нескольких осей (кубики, коды, карты).",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "Like",
  "left": { "type": "Var", "name": "item" },
  "right": { "type": "Const", "value": [\${1:1, 2, 2}] }
}`,
    {
      label: "snippet: Like (сравнение мультимножеств)",
      detail: "AST шаблон",
      info: "Сравнивает два массива без учёта порядка элементов.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "ToDigit",
  "target": { "type": "Var", "name": "item" }
}`,
    {
      label: "snippet: ToDigit (склейка цифр в число)",
      detail: "AST шаблон",
      info: "Преобразует массив цифр [1, 2, 3] в число 123.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "PermutationWithRepetitionSet",
  "element": {
    "type": "EnumerationList",
    "values": [\${1:1, 1, 2, 2}]
  }
}`,
    {
      label: "snippet: PermutationWithRepetitionSet (мультимножество)",
      detail: "SetNode шаблон",
      info: "Уникальные перестановки с повторениями.",
      type: "snippet",
    },
  ),
  snippetCompletion(
    `{
  "type": "DistinctSet",
  "element": {
    "type": "DecartSet",
    "dimensions": [
      { "type": "NumericSet", "start": 0, "end": 1 },
      { "type": "NumericSet", "start": 0, "end": 1 }
    ]
  },
  "substitutions": [[\${1:2, 1}]]
}`,
    {
      label: "snippet: DistinctSet (фактор-множество)",
      detail: "SetNode шаблон",
      info: "Уникальные орбиты относительно базиса подстановок.",
      type: "snippet",
    },
  ),
];

const TYPE_COMPLETIONS: Completion[] = Array.from(DOC_BY_TYPE.entries()).map(
  ([typeName, info]) => ({
    label: typeName,
    detail: info.kind === "set" ? "SetNode" : "AstNode",
    info: `${info.title}. ${info.desc}`,
    type: info.kind === "set" ? "class" : "function",
  }),
);

const FIELD_COMPLETIONS: Completion[] = [
  { label: '"type"', apply: '"type": ""', detail: "Тип узла", type: "property" },
  {
    label: '"comment"',
    apply: '"comment": ""',
    detail: "Пояснение к узлу (видно в дереве)",
    type: "property",
  },
  {
    label: '"verifierOptions"',
    apply: '"verifierOptions": {\n  "mode": "count",\n  "normalize": 1\n}',
    detail: "Режим верификатора и делитель вероятности",
    type: "property",
  },
  {
    label: '"params"',
    apply: '"params": {}',
    detail: "Параметры задачи",
    type: "property",
  },
  {
    label: '"substitutions"',
    apply: '"substitutions": [[2, 3, 4, 1]]',
    detail: "Базисные 1-based подстановки для DistinctSet",
    type: "property",
  },
  {
    label: '"sourceSet"',
    apply: '"sourceSet": {\n  "type": "NumericSet",\n  "start": 1,\n  "end": 6\n}',
    detail: "Пространство исходов",
    type: "property",
  },
  {
    label: '"verifier"',
    apply:
      '"verifier": {\n  "type": "Equals",\n  "left": { "type": "Var", "name": "item" },\n  "right": { "type": "Const", "value": 1 }\n}',
    detail: "Предикат проверки",
    type: "property",
  },
  {
    label: '"conditions"',
    apply: '"conditions": []',
    detail: "Массив ветвей And/Or",
    type: "property",
  },
  { label: '"dimensions"', apply: '"dimensions": []', detail: "Оси DecartSet", type: "property" },
  {
    label: '"range"',
    apply: '"range": { "start": 0, "end": 4 }',
    detail: "Границы цикла",
    type: "property",
  },
  {
    label: '"target"',
    apply: '"target": { "type": "Var", "name": "item" }',
    detail: "Целевой массив или число",
    type: "property",
  },
  {
    label: '"index"',
    apply: '"index": { "type": "Const", "value": 0 }',
    detail: "Индекс с 0",
    type: "property",
  },
];

function astCompletionSource(context: CompletionContext): CompletionResult | null {
  const line = context.state.doc.lineAt(context.pos);
  const textBefore = line.text.slice(0, context.pos - line.from);

  const typeValueMatch = textBefore.match(/"type"\s*:\s*"([a-zA-Z]*)$/);
  if (typeValueMatch) {
    return {
      from: context.pos - typeValueMatch[1].length,
      options: TYPE_COMPLETIONS,
      validFor: /^[a-zA-Z]*$/,
    };
  }

  const varNameMatch = textBefore.match(/"name"\s*:\s*"([a-zA-Z_0-9]*)$/);
  if (varNameMatch) {
    const docText = context.state.doc.sliceString(0, context.pos);
    const vars = new Set<string>(["item", "i", "j"]);
    for (const m of docText.matchAll(/"var"\s*:\s*"([a-zA-Z_]\w*)"/g)) {
      vars.add(m[1]);
    }
    return {
      from: context.pos - varNameMatch[1].length,
      options: Array.from(vars).map((v) => ({
        label: v,
        detail: v === "item" ? "Текущий исход из sourceSet" : "Переменная цикла",
        type: "variable",
      })),
    };
  }

  const word = context.matchBefore(/[\w"-]+/);
  if (!word && !context.explicit) return null;

  return {
    from: word ? word.from : context.pos,
    options: [...AST_SNIPPETS, ...FIELD_COMPLETIONS],
  };
}

const astHoverTooltip = hoverTooltip((view, pos): Tooltip | null => {
  const line = view.state.doc.lineAt(pos);
  const offsetInLine = pos - line.from;

  const regex = /"type"\s*:\s*"([a-zA-Z]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line.text)) !== null) {
    const fullStart = match.index;
    const fullEnd = match.index + match[0].length;
    if (offsetInLine >= fullStart && offsetInLine <= fullEnd) {
      const typeName = match[1];
      const info = DOC_BY_TYPE.get(typeName);
      if (!info) return null;

      return {
        pos: line.from + fullStart,
        end: line.from + fullEnd,
        above: true,
        create() {
          const dom = document.createElement("div");
          dom.className = "cm-ast-tooltip";

          const title = document.createElement("div");
          title.className = "cm-ast-tooltip__title";
          title.textContent = `${typeName} — ${info.title}`;
          dom.appendChild(title);

          if (info.signature) {
            const sig = document.createElement("div");
            sig.className = "cm-ast-tooltip__sig";
            sig.textContent = info.signature;
            dom.appendChild(sig);
          }

          const desc = document.createElement("div");
          desc.className = "cm-ast-tooltip__desc";
          desc.textContent = info.desc;
          dom.appendChild(desc);

          if (info.extra) {
            const extra = document.createElement("div");
            extra.className = "cm-ast-tooltip__extra";
            extra.textContent = info.extra;
            dom.appendChild(extra);
          }

          return { dom };
        },
      };
    }
  }
  return null;
});

const combJsonHighlight = HighlightStyle.define([
  { tag: tags.propertyName, color: "var(--color-accent)", fontWeight: "600" },
  { tag: tags.string, color: "var(--color-success)" },
  { tag: tags.number, color: "#e09132", fontWeight: "600" },
  { tag: tags.bool, color: "var(--color-danger)", fontWeight: "700" },
  { tag: tags.null, color: "var(--color-text-muted)", fontStyle: "italic" },
  { tag: [tags.brace, tags.squareBracket], color: "var(--color-text-muted)" },
]);

export function makeFontSizeExtension(scalePercent: number) {
  const px = Math.round(((13 * scalePercent) / 100) * 10) / 10;
  return EditorView.theme({
    "&": {
      fontSize: `${px}px`,
    },
  });
}

const combEditorTheme = EditorView.theme({
  "&": {
    height: "100%",
    backgroundColor: "var(--color-page)",
    color: "var(--color-text)",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    lineHeight: "1.6",
  },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "inherit",
  },
  ".cm-content": {
    padding: "12px 0",
    caretColor: "var(--color-accent)",
  },
  ".cm-gutters": {
    backgroundColor: "var(--color-surface-muted)",
    color: "var(--color-text-muted)",
    borderRight: "1px solid var(--color-border)",
    userSelect: "none",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    padding: "0 10px 0 12px",
    minWidth: "40px",
    fontSize: "0.9em",
    opacity: "0.75",
  },
  ".cm-foldGutter .cm-gutterElement": {
    padding: "0 4px",
    cursor: "pointer",
    opacity: "0.7",
  },
  ".cm-foldGutter .cm-gutterElement:hover": {
    opacity: "1",
    color: "var(--color-accent)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "var(--color-accent-muted)",
    color: "var(--color-accent)",
    fontWeight: "700",
    opacity: "1 !important",
  },
  ".cm-activeLine": {
    backgroundColor: "color-mix(in srgb, var(--color-accent) 7%, transparent)",
  },
  ".cm-matchingBracket": {
    backgroundColor: "var(--color-accent-muted)",
    outline: "1px solid color-mix(in srgb, var(--color-accent) 55%, transparent)",
    borderRadius: "2px",
  },
  ".cm-selectionBackground, ::selection": {
    backgroundColor: "var(--color-accent-muted) !important",
  },
  ".cm-cursor": {
    borderLeftColor: "var(--color-accent)",
    borderLeftWidth: "2px",
  },
  ".cm-tooltip": {
    border: "1px solid var(--color-border)",
    borderRadius: "var(--radius-md)",
    backgroundColor: "var(--color-surface)",
    color: "var(--color-text)",
    boxShadow: "var(--shadow-popover)",
    fontFamily: "var(--font-family)",
    fontSize: "12.5px",
    overflow: "hidden",
  },
  ".cm-tooltip-lint": {
    padding: "4px 6px",
  },
  ".cm-diagnostic": {
    padding: "6px 10px",
    borderRadius: "var(--radius-sm)",
    lineHeight: "1.45",
  },
  ".cm-diagnostic-error": {
    borderLeft: "3px solid var(--color-danger)",
    backgroundColor: "color-mix(in srgb, var(--color-danger) 10%, var(--color-surface))",
  },
  ".cm-diagnostic-warning": {
    borderLeft: "3px solid #e09132",
    backgroundColor: "color-mix(in srgb, #e09132 10%, var(--color-surface))",
  },
  ".cm-panels": {
    backgroundColor: "var(--color-surface)",
    color: "var(--color-text)",
    borderTop: "1px solid var(--color-border)",
  },
  ".cm-panel.cm-panel-lint": {
    backgroundColor: "var(--color-surface)",
    color: "var(--color-text)",
    fontFamily: "var(--font-family)",
    fontSize: "12.5px",
  },
  ".cm-panel.cm-panel-lint ul": {
    maxHeight: "130px",
    overflowY: "auto",
    margin: "0",
    padding: "6px",
    listStyle: "none",
  },
  ".cm-panel.cm-panel-lint li": {
    padding: "5px 10px",
    borderRadius: "var(--radius-sm)",
    cursor: "pointer",
  },
  ".cm-panel.cm-panel-lint li:hover": {
    backgroundColor: "var(--color-surface-hover)",
  },
  ".cm-panel.cm-panel-lint li[aria-selected]": {
    backgroundColor: "var(--color-accent-muted)",
    color: "var(--color-text)",
  },
  ".cm-panel.cm-panel-lint button[name='close']": {
    color: "var(--color-text-muted)",
    cursor: "pointer",
    padding: "4px 8px",
  },
  ".cm-tooltip-autocomplete > ul": {
    fontFamily: "var(--font-family)",
    fontSize: "12.5px",
  },
  ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
    backgroundColor: "var(--color-accent-muted)",
    color: "var(--color-text)",
  },
  ".cm-foldPlaceholder": {
    backgroundColor: "var(--color-surface-muted)",
    border: "1px solid var(--color-border)",
    borderRadius: "4px",
    color: "var(--color-text-muted)",
    padding: "0 5px",
    margin: "0 3px",
    fontFamily: "inherit",
    fontSize: "0.85em",
    cursor: "pointer",
  },
  ".cm-foldPlaceholder:hover": {
    borderColor: "var(--color-accent)",
    color: "var(--color-accent)",
  },
});

const ruPhrases = EditorState.phrases.of({
  "No diagnostics": "Ошибок и предупреждений не найдено",
  Diagnostics: "Диагностика AST",
  error: "ошибка",
  warning: "предупреждение",
  info: "инфо",
  next: "следующая",
  previous: "предыдущая",
  close: "закрыть",
});

export function createAstEditorSetup(
  initialScale: number,
  onDocChange: (nextText: string) => void,
) {
  const fontCompartment = new Compartment();

  const extensions = [
    ruPhrases,
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightActiveLine(),
    bracketMatching(),
    foldGutter(),
    lintGutter(),
    json(),
    history(),
    syntaxHighlighting(combJsonHighlight),
    combEditorTheme,
    fontCompartment.of(makeFontSizeExtension(initialScale)),
    keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap, ...foldKeymap, ...lintKeymap]),
    autocompletion({
      override: [astCompletionSource],
      activateOnTyping: true,
    }),
    linter((view) => lintTaskAstJson(view.state.doc.toString()), {
      delay: 220,
    }),
    astHoverTooltip,
    EditorView.lineWrapping,
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onDocChange(update.state.doc.toString());
      }
    }),
  ];

  return { extensions, fontCompartment };
}
