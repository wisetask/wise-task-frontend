import type { EditorTool } from "./selection";

const HINTS: Record<EditorTool, string> = {
  select:
    "Тяните по пустому месту — рамка, за ребро — дуга. Ctrl+клик — добавить к выбору, Ctrl+A — всё.",
  pan: "Тяните мышью, чтобы двигать холст. Колесо — масштаб. Граф в этом режиме не меняется.",
  vertex: "Кликайте по пустому месту, чтобы добавить вершины. Их можно перетаскивать.",
  edge: "Кликните по вершине, затем по другой или по пустому месту. Дважды по одной — петля, Esc — отмена.",
  delete: "Кликните по вершине или ребру, чтобы удалить. По выделенному — удалится всё выделенное.",
};

export const READONLY_HINT = "Только просмотр: граф можно двигать и масштабировать, но не менять.";

export function toolHint(tool: EditorTool, readonly: boolean): string {
  if (readonly) {
    return READONLY_HINT;
  }
  return HINTS[tool];
}
