const COLORS = [
  "var(--color-accent)",
  "var(--graph-active)",
  "var(--color-success)",
  "var(--color-danger)",
  "color-mix(in oklch, var(--color-accent), var(--color-danger))",
  "color-mix(in oklch, var(--graph-active), var(--color-success))",
];

export const CATEGORY_COLORS = COLORS.length;

export function categoryColor(category: string): number {
  const text = category.trim().toLowerCase();
  let hash = 0;
  for (let index = 0; index < text.length; index++) {
    hash = (hash * 31 + text.charCodeAt(index)) % 100003;
  }
  return hash % CATEGORY_COLORS;
}

export function categoryStyle(category: string): Record<string, string> {
  return { "--cat": COLORS[categoryColor(category)] };
}
