import { describe, expect, it } from "vitest";
import { routeMeta } from "./routeMeta";

describe("routeMeta", () => {
  it("treats the sandbox as the home page", () => {
    expect(routeMeta("sandbox", "/sandbox")).toMatchObject({
      title: "WiseTask — задачи и алгоритмы на графах",
      path: "/",
      isIndexed: true,
    });
  });

  it("describes public pages in their own words", () => {
    const algorithms = routeMeta("algorithms", "/algorithms");
    const relations = routeMeta("relations", "/relations");
    expect(algorithms.title).toBe("Алгоритмы на графах");
    expect(algorithms.description).not.toBe(relations.description);
    expect(algorithms.isIndexed).toBe(true);
  });

  it("keeps private and unknown pages out of search", () => {
    expect(routeMeta("solutions", "/solutions").isIndexed).toBe(false);
    expect(routeMeta("not-found", "/abc").isIndexed).toBe(false);
    expect(routeMeta("ui-kit", "/ui-kit").isIndexed).toBe(false);
  });
});
