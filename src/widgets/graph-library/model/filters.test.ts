import { describe, expect, it } from "vitest";
import { parseQuery, stringifyQuery } from "vue-router";
import {
  emptyLibraryFilters,
  filtersFromQuery,
  filtersToQuery,
  hasLibraryFilters,
} from "./filters";

describe("library URL filters", () => {
  it("round-trips all filters and the number of loaded pages", () => {
    const filters = {
      name: "Эйлер + граф",
      mine: true,
      direction: "undirected" as const,
      vertices: 8,
      pages: 3,
    };
    expect(filtersFromQuery(parseQuery(stringifyQuery(filtersToQuery(filters))))).toEqual(filters);
    expect(hasLibraryFilters(filters)).toBe(true);
  });

  it("omits defaults", () => {
    const filters = emptyLibraryFilters();
    expect(stringifyQuery(filtersToQuery(filters))).toBe("");
    expect(hasLibraryFilters(filters)).toBe(false);
  });

  it("drops malformed or repeated values and keeps a zero vertex filter", () => {
    expect(
      filtersFromQuery(
        parseQuery("name=one&name=two&mine=false&direction=all&vertices=2.5&pages=0"),
      ),
    ).toEqual(emptyLibraryFilters());
    expect(filtersFromQuery(parseQuery("vertices=2147483648&pages=-1"))).toEqual(
      emptyLibraryFilters(),
    );
    expect(filtersFromQuery(parseQuery("vertices=0&direction=directed")).vertices).toBe(0);
    expect(filtersFromQuery(parseQuery("name=%20Цикл%20")).name).toBe("Цикл");
  });
});
