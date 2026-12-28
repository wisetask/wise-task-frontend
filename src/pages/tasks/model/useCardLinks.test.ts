// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { linkPoints } from "./useCardLinks";

describe("linkPoints", () => {
  it("alternates the left and right sides of the cards", () => {
    const area = new DOMRect(100, 50, 600, 900);
    const cards = [new DOMRect(120, 60, 500, 100), new DOMRect(120, 180, 500, 80)];
    expect(linkPoints(cards, area)).toEqual([
      { x: 46, y: 60 },
      { x: 494, y: 170 },
    ]);
  });
});
