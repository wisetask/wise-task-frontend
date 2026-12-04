import { describe, expect, it } from "vitest";
import { CATEGORY_IDEAS, categoryIdeas } from "./suggestions";

describe("constructor suggestions", () => {
  it("offers categories that fit what is typed", () => {
    expect(categoryIdeas("")).toEqual(CATEGORY_IDEAS);
    expect(categoryIdeas("па")).toEqual(["Паросочетания"]);
    expect(categoryIdeas("Деревья")).toEqual([]);
    expect(categoryIdeas("рас")).toEqual(["Раскраска"]);
  });
});
