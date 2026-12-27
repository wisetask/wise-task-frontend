import { describe, expect, it } from "vitest";
import { arcPath, arcPoints, arcTop, bendThrough, MAX_BEND, newArcBend, settleBend } from "./arc";

const LEFT = { x: 0, y: 0 };
const RIGHT = { x: 200, y: 0 };

function numbersOf(path: string): number[] {
  return path
    .split(" ")
    .filter((part) => part !== "M" && part !== "A")
    .map(Number);
}

describe("graph arcs", () => {
  it("starts and ends on the vertex borders", () => {
    const [startX, startY, , , , , , endX, endY] = numbersOf(arcPath(LEFT, RIGHT, 18, 60));

    expect(Math.hypot(startX, startY)).toBeCloseTo(18, 1);
    expect(Math.hypot(endX - 200, endY)).toBeCloseTo(18, 1);
  });

  it("stays on one ellipse that passes through both centers", () => {
    const [startX, startY, along, aside, tilt] = numbersOf(arcPath(LEFT, RIGHT, 18, 60));
    const center = { x: 100, y: 60 - aside };
    const onEllipse = (x: number, y: number) =>
      ((x - center.x) / along) ** 2 + ((y - center.y) / aside) ** 2;

    expect(tilt).toBe(0);
    expect(onEllipse(0, 0)).toBeCloseTo(1, 3);
    expect(onEllipse(200, 0)).toBeCloseTo(1, 3);
    expect(onEllipse(startX, startY)).toBeCloseTo(1, 3);
  });

  it("changes only the squeeze of the ellipse when the bend changes", () => {
    const flat = numbersOf(arcPath(LEFT, RIGHT, 18, 20));
    const round = numbersOf(arcPath(LEFT, RIGHT, 18, 80));

    expect(round[2]).toBe(flat[2]);
    expect(round[3]).toBeCloseTo(flat[3] * 4);
  });

  it("turns to the other side when the bend is negative", () => {
    expect(arcTop(LEFT, RIGHT, 40)).toEqual({ x: 100, y: 40 });
    expect(arcTop(LEFT, RIGHT, -40)).toEqual({ x: 100, y: -40 });
    expect(numbersOf(arcPath(LEFT, RIGHT, 18, 40))[6]).toBe(0);
    expect(numbersOf(arcPath(LEFT, RIGHT, 18, -40))[6]).toBe(1);
  });

  it("hides the arc when the vertices touch", () => {
    expect(arcPath(LEFT, { x: 30, y: 0 }, 18, 40)).toBe("");
  });

  it("finds the bend that puts the arc under any grabbed point", () => {
    const source = { x: 10, y: 20 };
    const target = { x: 160, y: 220 };

    for (const point of arcPoints(source, target, -70)) {
      expect(bendThrough(source, target, point)).toBeCloseTo(-70);
    }
  });

  it("does not blow up when grabbed near a vertex", () => {
    expect(Math.abs(bendThrough(LEFT, RIGHT, { x: 199, y: 10 }))).toBeLessThan(40);
  });

  it("straightens a slightly bent edge and limits a huge bend", () => {
    expect(settleBend(5)).toBeNull();
    expect(settleBend(-30.4)).toBe(-30);
    expect(settleBend(5000)).toBe(MAX_BEND);
  });

  it("picks a visible bend for a new arc", () => {
    expect(newArcBend(LEFT, RIGHT)).toBe(50);
    expect(newArcBend(LEFT, { x: 40, y: 0 })).toBe(24);
  });
});
