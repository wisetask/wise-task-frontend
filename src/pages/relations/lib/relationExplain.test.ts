import { describe, expect, it } from "vitest";
import {
  cellTerms,
  findViolation,
  freshMarks,
  pairHint,
  pairsToText,
  parsePairs,
  violationMarks,
  violationVertices,
} from "./relationExplain";
import { cutPaths, pairSelection } from "./relationGraph";

const CHAIN = [
  [0, 1, 0],
  [0, 0, 1],
  [0, 0, 0],
];

const CYCLE = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 0],
];

describe("findViolation", () => {
  it("finds a missing loop", () => {
    const violation = findViolation(CHAIN, "reflexive");
    expect(violation?.missing).toEqual([{ row: 0, col: 0 }]);
  });

  it("finds a pair without its mirror", () => {
    const violation = findViolation(CHAIN, "symmetric");
    expect(violation?.present).toEqual([{ row: 0, col: 1 }]);
    expect(violation?.missing).toEqual([{ row: 1, col: 0 }]);
    expect(violation?.text).toBe("Пара (1, 2) есть, а (2, 1) нет.");
  });

  it("finds two opposite pairs", () => {
    const violation = findViolation(CYCLE, "antisymmetric");
    expect(violation?.present.length).toBe(2);
    expect(findViolation(CHAIN, "antisymmetric")).toBeNull();
  });

  it("finds a broken chain for transitivity", () => {
    const violation = findViolation(CHAIN, "transitive");
    expect(violation?.missing).toEqual([{ row: 0, col: 2 }]);
    expect(violationMarks(violation).length).toBe(3);
    expect(violationVertices(violation)).toEqual([0, 1, 2]);
  });

  it("returns null when the property holds", () => {
    expect(findViolation(CYCLE, "symmetric")).toBeNull();
    expect(violationMarks(null)).toEqual([]);
  });
});

describe("cellTerms", () => {
  it("marks the terms where both factors are not zero", () => {
    const terms = cellTerms(CHAIN, CHAIN, 0, 2, "classic");
    expect(terms.length).toBe(3);
    expect(terms[1].active).toBe(true);
    expect(terms[1].text).toBe("1 · 1");
    expect(terms[0].active).toBe(false);
  });

  it("uses the sign of the multiply kind", () => {
    expect(cellTerms(CHAIN, CHAIN, 0, 2, "logical")[1].text).toBe("1 ∧ 1");
    expect(cellTerms(CHAIN, CHAIN, 0, 2, "tropical")[1].text).toBe("1 + 1");
  });
});

describe("freshMarks", () => {
  it("marks cells that became non zero", () => {
    const after = [
      [0, 0, 1],
      [0, 0, 0],
      [0, 0, 0],
    ];
    expect(freshMarks(CHAIN, after)).toEqual([{ row: 0, col: 2, kind: "fresh" }]);
  });
});

describe("parsePairs", () => {
  it("reads pairs in any separators", () => {
    const parsed = parsePairs("(1,2) 2 3; 4-1");
    expect(parsed.error).toBe("");
    expect(parsed.matrix?.length).toBe(4);
    expect(parsed.matrix?.[0][1]).toBe(1);
    expect(parsed.matrix?.[3][0]).toBe(1);
  });

  it("keeps at least three elements", () => {
    expect(parsePairs("1 2").matrix?.length).toBe(3);
  });

  it("reports mistakes", () => {
    expect(parsePairs("").error).not.toBe("");
    expect(parsePairs("1 2, 3").error).toBe("У последней пары нет второго элемента.");
    expect(parsePairs("1 20").error).not.toBe("");
  });

  it("writes pairs back to text", () => {
    expect(pairsToText(CHAIN)).toBe("1 2, 2 3");
  });
});

describe("graph helpers", () => {
  it("cuts paths to the given number of edges", () => {
    expect(cutPaths([[0, 1, 2]], 1)).toEqual([[0, 1]]);
  });

  it("selects an edge only when the pair exists", () => {
    expect(pairSelection(CHAIN, 0, 1, "any").edgeIds).toEqual(["e0-1"]);
    expect(pairSelection(CHAIN, 1, 0, "any").edgeIds).toEqual([]);
  });
});

describe("pairHint", () => {
  it("explains a present pair, a missing pair and a loop", () => {
    expect(pairHint(CHAIN, 0, 1)).toContain("стрелка 1 → 2");
    expect(pairHint(CHAIN, 1, 0)).toContain("Пары (2, 1) нет");
    expect(pairHint(CHAIN, 0, 0)).toContain("нет петли");
  });
});
