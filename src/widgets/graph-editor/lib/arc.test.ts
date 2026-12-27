import { describe, expect, it } from "vitest";
import {
  arcPath,
  arcPoints,
  arcTop,
  ellipseOf,
  grabArc,
  MAX_BEND,
  newArc,
  pullArc,
  settleArc,
} from "./arc";
import type { Point } from "./geometry";

const LEFT = { x: 0, y: 0 };
const RIGHT = { x: 200, y: 0 };

function numbersOf(path: string): number[] {
  return path
    .split(" ")
    .filter((part) => part !== "M" && part !== "A")
    .map(Number);
}

function drag(
  source: Point,
  target: Point,
  arc: { bend: number; lean: number },
  from: Point,
  to: Point,
) {
  return pullArc(source, target, grabArc(source, target, arc, from), to);
}

describe("graph arcs", () => {
  it.each([
    { bend: 60, lean: 0 },
    { bend: 60, lean: 70 },
    { bend: -90, lean: -50 },
  ])("starts and ends on the vertex borders for %o", (arc) => {
    const numbers = numbersOf(arcPath(LEFT, RIGHT, 18, arc));

    expect(Math.hypot(numbers[0], numbers[1])).toBeCloseTo(18, 1);
    expect(Math.hypot(numbers[7] - 200, numbers[8])).toBeCloseTo(18, 1);
  });

  it("stays on one ellipse that passes through both centers even when it leans", () => {
    const source = { x: 10, y: 20 };
    const target = { x: 170, y: 140 };
    const arc = { bend: 70, lean: 40 };
    const { long, short, tilt } = ellipseOf(source, target, arc);
    const top = arcTop(source, target, arc);
    const middle = { x: 90, y: 80 };
    const center = { x: 2 * middle.x - top.x, y: 2 * middle.y - top.y };
    const turn = (tilt * Math.PI) / 180;

    for (const point of [source, target, top, ...arcPoints(source, target, arc)]) {
      const dx = point.x - center.x;
      const dy = point.y - center.y;
      const along = dx * Math.cos(turn) + dy * Math.sin(turn);
      const aside = -dx * Math.sin(turn) + dy * Math.cos(turn);
      expect((along / long) ** 2 + (aside / short) ** 2).toBeCloseTo(1, 6);
    }
  });

  it("puts the top where bend and lean say", () => {
    expect(arcTop(LEFT, RIGHT, { bend: 40, lean: 0 })).toEqual({ x: 100, y: 40 });
    expect(arcTop(LEFT, RIGHT, { bend: -40, lean: 30 })).toEqual({ x: 130, y: -40 });
    expect(numbersOf(arcPath(LEFT, RIGHT, 18, { bend: 40, lean: 0 }))[6]).toBe(0);
    expect(numbersOf(arcPath(LEFT, RIGHT, 18, { bend: -40, lean: 0 }))[6]).toBe(1);
  });

  it("does not let a flat arc lean past the vertices", () => {
    expect(arcTop(LEFT, RIGHT, { bend: 10, lean: 500 }).x).toBeCloseTo(100 + 100 / 3 + 10);
    expect(arcTop(LEFT, RIGHT, { bend: 200, lean: 500 }).x).toBeCloseTo(200);
  });

  it("hides the arc when the vertices touch", () => {
    expect(arcPath(LEFT, { x: 30, y: 0 }, 18, { bend: 40, lean: 0 })).toBe("");
  });

  it("does not jump when grabbed", () => {
    const arc = { bend: 50, lean: -20 };
    const pointer = { x: 60, y: 44 };
    const pulled = drag(LEFT, RIGHT, arc, pointer, pointer);

    expect(pulled.bend).toBeCloseTo(arc.bend);
    expect(pulled.lean).toBeCloseTo(arc.lean);
  });

  it("carries the grabbed point along with the pointer in both directions", () => {
    const straight = { bend: 0, lean: 0 };
    const pulled = drag(LEFT, RIGHT, straight, { x: 100, y: 0 }, { x: 140, y: 60 });

    expect(pulled.bend).toBeCloseTo(60);
    expect(pulled.lean).toBeCloseTo(40);
    expect(arcTop(LEFT, RIGHT, pulled)).toMatchObject({ x: 140, y: 60 });
  });

  it("straightens a slightly bent edge, evens a slight lean and limits huge values", () => {
    expect(settleArc({ bend: 5, lean: 80 })).toBeNull();
    expect(settleArc({ bend: -30.4, lean: 4 })).toEqual({ bend: -30, lean: 0 });
    expect(settleArc({ bend: 5000, lean: -5000 })).toEqual({ bend: MAX_BEND, lean: -MAX_BEND });
  });

  it("picks a visible bend for a new arc", () => {
    expect(newArc(LEFT, RIGHT)).toEqual({ bend: 50, lean: 0 });
    expect(newArc(LEFT, { x: 40, y: 0 })).toEqual({ bend: 24, lean: 0 });
  });
});
