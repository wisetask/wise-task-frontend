import type { LocationQuery, LocationQueryRaw } from "vue-router";

export interface LibraryFilters {
  name: string;
  mine: boolean;
  direction: "all" | "directed" | "undirected";
  vertices: number | null;
  pages: number;
}

export function emptyLibraryFilters(): LibraryFilters {
  return { name: "", mine: false, direction: "all", vertices: null, pages: 1 };
}

export function integerFromQuery(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }
  const number = Number(value);
  return number <= 2147483647 ? number : null;
}

export function filtersFromQuery(query: LocationQuery): LibraryFilters {
  const filters = emptyLibraryFilters();
  filters.name = typeof query.name === "string" ? query.name.trim() : "";
  filters.mine = query.mine === "1";
  if (query.direction === "directed" || query.direction === "undirected") {
    filters.direction = query.direction;
  }
  filters.vertices = integerFromQuery(query.vertices);
  filters.pages = Math.max(1, integerFromQuery(query.pages) ?? 1);
  return filters;
}

export function filtersToQuery(filters: LibraryFilters): LocationQueryRaw {
  return {
    name: filters.name || undefined,
    mine: filters.mine ? "1" : undefined,
    direction: filters.direction === "all" ? undefined : filters.direction,
    vertices: filters.vertices === null ? undefined : String(filters.vertices),
    pages: filters.pages > 1 ? String(filters.pages) : undefined,
  };
}

export function hasLibraryFilters(filters: LibraryFilters): boolean {
  return (
    filters.name !== "" || filters.mine || filters.direction !== "all" || filters.vertices !== null
  );
}
