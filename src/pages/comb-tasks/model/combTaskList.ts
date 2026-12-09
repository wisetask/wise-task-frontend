import type { LocationQuery, LocationQueryRaw } from "vue-router";
import type { SetNode, TaskAst } from "@/entities/combinatorics";

export type CombStatusFilter = "all" | "solved" | "unsolved";

export interface CombTaskFilter {
  query: string;
  category: string;
  status: CombStatusFilter;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

export const DEFAULT_PAGE_SIZE = 12;

export function emptyCombFilter(): CombTaskFilter {
  return {
    query: "",
    category: "",
    status: "all",
  };
}

export function isCombFilterEmpty(f: CombTaskFilter): boolean {
  return f.query.trim() === "" && f.category.trim() === "" && f.status === "all";
}

export function filterFromQuery(q: LocationQuery): CombTaskFilter {
  const statusRaw = typeof q.status === "string" ? q.status : "";
  const status: CombStatusFilter =
    statusRaw === "solved" || statusRaw === "unsolved" ? statusRaw : "all";

  return {
    query: typeof q.q === "string" ? q.q : "",
    category: typeof q.category === "string" ? q.category : "",
    status,
  };
}

export function pageFromQuery(q: LocationQuery): number {
  const raw = typeof q.page === "string" ? parseInt(q.page, 10) : 1;
  return Number.isFinite(raw) && raw >= 1 ? raw : 1;
}

export function queryFromState(f: CombTaskFilter, page: number): LocationQueryRaw {
  const out: LocationQueryRaw = {};
  if (f.query.trim()) out.q = f.query.trim();
  if (f.category.trim()) out.category = f.category.trim();
  if (f.status !== "all") out.status = f.status;
  if (page > 1) out.page = String(page);
  return out;
}

export function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function foundTasksText(count: number): string {
  const verb = pluralRu(count, "Найдена", "Найдено", "Найдено");
  const noun = pluralRu(count, "задача", "задачи", "задач");
  return `${verb} ${count} ${noun}`;
}

export function highlightParts(text: string, needle: string): HighlightPart[] {
  const q = needle.trim();
  if (!q || !text) return [{ text, match: false }];

  const lowerText = text.toLocaleLowerCase("ru");
  const lowerNeedle = q.toLocaleLowerCase("ru");
  const parts: HighlightPart[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const idx = lowerText.indexOf(lowerNeedle, cursor);
    if (idx === -1) {
      parts.push({ text: text.slice(cursor), match: false });
      break;
    }
    if (idx > cursor) {
      parts.push({ text: text.slice(cursor, idx), match: false });
    }
    parts.push({ text: text.slice(idx, idx + q.length), match: true });
    cursor = idx + q.length;
  }

  return parts;
}

export function extractPopularCategories(tasks: readonly TaskAst[], limit = 14): string[] {
  const counts = new Map<string, number>();
  for (const t of tasks) {
    const cat = t.metadata.category?.trim();
    if (cat) {
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru"))
    .slice(0, limit)
    .map(([cat]) => cat);
}

export function filterAndPaginateTasks(
  allTasks: readonly TaskAst[],
  filter: CombTaskFilter,
  solvedIds: ReadonlySet<string>,
  page: number,
  pageSize: number,
  mode: "paged" | "append" = "paged",
): { items: TaskAst[]; pagination: PaginationState } {
  const q = filter.query.trim().toLocaleLowerCase("ru");
  const cat = filter.category.trim();

  const filtered = allTasks.filter((task) => {
    if (cat && task.metadata.category?.trim() !== cat) return false;
    if (filter.status === "solved" && !solvedIds.has(task.id)) return false;
    if (filter.status === "unsolved" && solvedIds.has(task.id)) return false;

    if (q) {
      const inName = task.metadata.name.toLocaleLowerCase("ru").includes(q);
      const inDesc = task.metadata.desc.toLocaleLowerCase("ru").includes(q);
      const inTags = (task.metadata.tags ?? []).some((tag) =>
        tag.toLocaleLowerCase("ru").includes(q),
      );
      if (!inName && !inDesc && !inTags) return false;
    }
    return true;
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const items =
    mode === "append"
      ? filtered.slice(0, safePage * pageSize)
      : filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return {
    items,
    pagination: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
      hasPrev: safePage > 1,
      hasNext: safePage < totalPages,
    },
  };
}

export function describeSetNode(node: SetNode): string {
  switch (node.type) {
    case "NumericSet":
      return `числа [${node.start}..${node.end}]`;
    case "DecartSet":
      return `декартово произведение (${node.dimensions.map(describeSetNode).join(" × ")})`;
    case "CombinationSet":
      return `сочетания по ${node.length} из множества: ${describeSetNode(node.element)}`;
    case "PermutationSet":
      return `перестановки${node.length ? ` по ${node.length}` : ""} из множества: ${describeSetNode(node.element)}`;
    case "PermutationWithRepetitionSet":
      return `перестановки с повторениями из: ${describeSetNode(node.element)}`;
    case "DistinctSet":
      return `уникальные классы эквивалентности из: ${describeSetNode(node.element)}`;
    case "SubSet":
      return `подмножества из множества: ${describeSetNode(node.element)}`;
    case "UnionSet":
      return `объединение ${node.sets.length} множеств`;
    case "EnumerationList":
      return `перечисление (${node.values.length} элементов)`;
  }
}

export function shortSetBadge(node: SetNode): string {
  switch (node.type) {
    case "CombinationSet":
      return `C(n, ${node.length})`;
    case "PermutationSet":
      return node.length ? `A(n, ${node.length})` : "P(n)";
    case "PermutationWithRepetitionSet":
      return "P̃(n)";
    case "DistinctSet":
      return "Фактор-множ.";
    case "DecartSet":
      return `Декарт ×${node.dimensions.length}`;
    case "NumericSet":
      return `[${node.start}..${node.end}]`;
    case "SubSet":
      return "Подмножества";
    case "UnionSet":
      return "Объединение";
    case "EnumerationList":
      return `Список (${node.values.length})`;
  }
}
