import { describe, expect, it } from "vitest";
import { CATEGORY_COLORS, categoryColor, categoryStyle } from "./categoryColor";

describe("category colour", () => {
  it("is the same for the same category", () => {
    expect(categoryColor("Деревья")).toBe(categoryColor(" деревья "));
    expect(categoryColor("Деревья")).toBeLessThan(CATEGORY_COLORS);
    expect(categoryColor("")).toBe(0);
  });

  it("is passed to styles as a variable", () => {
    expect(categoryStyle("")).toEqual({ "--cat": "var(--color-accent)" });
    expect(categoryStyle("Деревья")).toEqual(categoryStyle(" деревья "));
  });
});
