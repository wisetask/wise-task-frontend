import type { LocationQuery, LocationQueryRaw } from "vue-router";

export const GRAPHQL_INT_MAX = 2_147_483_647;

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

export function parseCount(value: unknown): number | null {
  if (typeof value !== "string" || value === "") {
    return null;
  }

  for (const character of value) {
    if (character < "0" || character > "9") {
      return null;
    }
  }

  const count = Number(value);
  if (count > GRAPHQL_INT_MAX) {
    return null;
  }
  return count;
}

export function filtersFromQuery(query: LocationQuery): LibraryFilters {
  const filters = emptyLibraryFilters();
  if (typeof query.name === "string") {
    filters.name = query.name.trim();
  }
  filters.mine = query.mine === "1";
  if (query.direction === "directed" || query.direction === "undirected") {
    filters.direction = query.direction;
  }
  filters.vertices = parseCount(query.vertices);
  filters.pages = Math.max(1, parseCount(query.pages) ?? 1);
  return filters;
}

export function filtersToQuery(filters: LibraryFilters): LocationQueryRaw {
  const query: LocationQueryRaw = {};
  if (filters.name !== "") {
    query.name = filters.name;
  }
  if (filters.mine) {
    query.mine = "1";
  }
  if (filters.direction !== "all") {
    query.direction = filters.direction;
  }
  if (filters.vertices !== null) {
    query.vertices = String(filters.vertices);
  }
  if (filters.pages > 1) {
    query.pages = String(filters.pages);
  }
  return query;
}

export function hasLibraryFilters(filters: LibraryFilters): boolean {
  return (
    filters.name !== "" || filters.mine || filters.direction !== "all" || filters.vertices !== null
  );
}
