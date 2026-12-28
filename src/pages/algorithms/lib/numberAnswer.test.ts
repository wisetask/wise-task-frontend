import { describe, expect, it } from "vitest";
import { readNumberAnswer } from "./numberAnswer";

describe("readNumberAnswer", () => {
  it("reads numbers the way people type them", () => {
    expect(readNumberAnswer(" 7 ", ["7"])).toBe("7");
    expect(readNumberAnswer("−3", ["-3"])).toBe("-3");
    expect(readNumberAnswer("2,5", ["4"])).toBe("2.5");
    expect(readNumberAnswer("∞", ["4"])).toBe("∞");
  });

  it("forgives rounding of sums", () => {
    expect(readNumberAnswer("0.3", [String(0.1 + 0.2)])).toBe(String(0.1 + 0.2));
  });

  it("does not take text for an answer", () => {
    expect(readNumberAnswer("", ["1"])).toBeNull();
    expect(readNumberAnswer("пять", ["5"])).toBeNull();
  });
});
