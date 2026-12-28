import { describe, expect, it } from "vitest";
import { sideStaggerDelay, staggerDelay } from "./stagger";

describe("stagger delays", () => {
  it("grow with the index", () => {
    expect(staggerDelay(0, 30)).toBe("0ms");
    expect(staggerDelay(3, 30)).toBe("90ms");
    expect(staggerDelay(2, 90, 120)).toBe("300ms");
  });

  it("stop growing in long side lists", () => {
    expect(sideStaggerDelay(0)).toBe("200ms");
    expect(sideStaggerDelay(15)).toBe("800ms");
    expect(sideStaggerDelay(40)).toBe("800ms");
  });
});
