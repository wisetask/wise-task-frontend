import { describe, expect, it } from "vitest";
import { buildModularChords, gcd, integerResonance } from "./stringArt";

describe("gcd", () => {
  it("computes greatest common divisor accurately", () => {
    expect(gcd(7, 180)).toBe(1);
    expect(gcd(3, 180)).toBe(3);
    expect(gcd(12, 18)).toBe(6);
  });
});

describe("buildModularChords", () => {
  it("builds n - 1 non-degenerate chords for k = 2 (cardioid)", () => {
    // Для k = 2 единственная неподвижная точка i = 0 (2*0 ≡ 0 mod n), остальные n - 1 дают хорды
    const chords = buildModularChords(60, 2, 100, 100, 50);
    expect(chords.length).toBe(59);
  });

  it("supports fractional k for smooth animation", () => {
    const chords = buildModularChords(60, 2.35, 100, 100, 50);
    expect(chords.length).toBeGreaterThan(55);
  });
});

describe("integerResonance", () => {
  it("peaks at integer multipliers and vanishes away from integers", () => {
    expect(integerResonance(3).strength).toBe(1);
    expect(integerResonance(3.5).strength).toBe(0);
    expect(integerResonance(2.95).strength).toBeGreaterThan(0);
  });
});
