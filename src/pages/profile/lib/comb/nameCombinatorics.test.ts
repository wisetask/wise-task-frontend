import { describe, expect, it } from "vitest";
import {
  arrangements,
  combFarewellFact,
  combNameFacts,
  factorial,
  findDuplicatePair,
  generateDerangement,
  orbitLetters,
  orbitSize,
  sampleOrderedIndices,
  uniqueAnagramsCount,
} from "./nameCombinatorics";

describe("orbitSize & orbitLetters", () => {
  it("clamps orbit size between 5 and 12", () => {
    expect(orbitSize("Ян")).toBe(5);
    expect(orbitSize("Дмитрий")).toBe(7);
    expect(orbitSize("Константиновна")).toBe(12);
  });

  it("pads short names with middle dots and uppercases characters", () => {
    expect(orbitLetters("Ян", 5)).toEqual(["Я", "Н", "·", "·", "·"]);
    expect(orbitLetters("Дмитрий", 7)).toEqual(["Д", "М", "И", "Т", "Р", "И", "Й"]);
  });
});

describe("combinatorial formulas", () => {
  it("computes factorials and arrangements accurately", () => {
    expect(factorial(5)).toBe(120);
    expect(factorial(7)).toBe(5040);
    expect(arrangements(7, 3)).toBe(210);
  });

  it("accounts for repeated letters in uniqueAnagramsCount", () => {
    // «Дмитрий»: 7 букв, буква И встречается 2 раза -> 7! / 2! = 2520
    expect(uniqueAnagramsCount(["Д", "М", "И", "Т", "Р", "И", "Й"])).toBe(2520);
    // «Анна»: 4! / (2! * 2!) = 6
    expect(uniqueAnagramsCount(["А", "Н", "Н", "А"])).toBe(6);
  });

  it("finds duplicate letter indices for Dirichlet principle", () => {
    expect(findDuplicatePair(["Д", "М", "И", "Т", "Р", "И", "Й"])).toEqual([2, 5]);
    expect(findDuplicatePair(["И", "В", "А", "Н"])).toEqual([]);
  });
});

describe("generateDerangement & sampleOrderedIndices", () => {
  it("produces a valid derangement with no fixed points (σ(i) !== i)", () => {
    for (let n = 5; n <= 12; n++) {
      const perm = generateDerangement(n, 2026 + n);
      expect(perm.length).toBe(n);
      expect(new Set(perm).size).toBe(n);
      for (let i = 0; i < n; i++) {
        expect(perm[i]).not.toBe(i);
      }
    }
  });

  it("samples k distinct indices in order", () => {
    const picked = sampleOrderedIndices(7, 3, 99);
    expect(picked.length).toBe(3);
    expect(new Set(picked).size).toBe(3);
  });
});

describe("combNameFacts & combFarewellFact", () => {
  it("generates personalized facts and farewell text", () => {
    const facts = combNameFacts("Дмитрий", 7);
    expect(facts[0]).toContain("2\u00A0520");
    expect(facts[1]).toContain("128");
    expect(facts[2]).toContain("210");
    expect(facts[3]).toContain("Дирихле");

    expect(combFarewellFact(7)).toContain("5\u00A0040");
  });
});
