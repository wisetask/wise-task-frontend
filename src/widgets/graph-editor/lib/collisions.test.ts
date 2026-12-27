import { describe, expect, it } from "vitest";
import { addVertex, createEmptyGraph, type Graph } from "@/entities/graph";
import {
  freeSpot,
  keepApart as keepApartById,
  mergePoint,
  MIN_VERTEX_DISTANCE,
  wouldOverlap,
} from "./collisions";
import type { Point } from "./geometry";

const NAMES = ["a", "b", "c"];

function graphWith(points: [string, number, number][]): Graph {
  return points.reduce((graph, [, x, y]) => addVertex(graph, x, y), createEmptyGraph(false));
}

function keepApart(graph: Graph, moving: string[], dragged: string, wanted: Point): Point {
  const idOf = (name: string) => graph.vertices[NAMES.indexOf(name)].id;
  return keepApartById(graph, moving.map(idOf), idOf(dragged), wanted);
}

function gap(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

describe("keepApart", () => {
  it("leaves a free spot alone", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 200, 0],
    ]);

    expect(keepApart(graph, ["a"], "a", { x: 100, y: 30 })).toEqual({ x: 100, y: 30 });
  });

  it("stops a dragged vertex at the edge of another one", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 200, 0],
    ]);

    const point = keepApart(graph, ["a"], "a", { x: 190, y: 0 });

    expect(point.x).toBeCloseTo(200 - MIN_VERTEX_DISTANCE);
    expect(point.y).toBeCloseTo(0);
  });

  it("slides around a vertex instead of stopping dead", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 200, 0],
    ]);

    const point = keepApart(graph, ["a"], "a", { x: 195, y: 20 });

    expect(gap(point, { x: 200, y: 0 })).toBeCloseTo(MIN_VERTEX_DISTANCE);
    expect(point.y).toBeGreaterThan(20);
  });

  it("pushes out of an exact overlap", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 200, 0],
    ]);

    const point = keepApart(graph, ["a"], "a", { x: 200, y: 0 });

    expect(gap(point, { x: 200, y: 0 })).toBeCloseTo(MIN_VERTEX_DISTANCE);
  });

  it("keeps every vertex of a dragged group away from the others", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 0, 100],
      ["c", 300, 100],
    ]);

    const point = keepApart(graph, ["a", "b"], "a", { x: 300, y: 0 });
    const dx = point.x - 0;
    const dy = point.y - 0;

    expect(gap({ x: 0 + dx, y: 100 + dy }, { x: 300, y: 100 })).toBeGreaterThanOrEqual(
      MIN_VERTEX_DISTANCE - 0.001,
    );
  });

  it("does not push group members away from each other", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 10, 0],
    ]);

    expect(keepApart(graph, ["a", "b"], "a", { x: 50, y: 50 })).toEqual({ x: 50, y: 50 });
  });

  it("finds room between two close vertices", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 200, -30],
      ["c", 200, 30],
    ]);

    const point = keepApart(graph, ["a"], "a", { x: 200, y: 0 });

    expect(gap(point, { x: 200, y: -30 })).toBeGreaterThanOrEqual(MIN_VERTEX_DISTANCE - 0.001);
    expect(gap(point, { x: 200, y: 30 })).toBeGreaterThanOrEqual(MIN_VERTEX_DISTANCE - 0.001);
  });

  it("pops a vertex that already overlaps another one out as soon as it is dragged", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 10, 0],
    ]);

    const point = keepApart(graph, ["a"], "a", { x: 5, y: 0 });

    expect(gap(point, { x: 10, y: 0 })).toBeCloseTo(MIN_VERTEX_DISTANCE);
  });
});

describe("freeSpot", () => {
  it("keeps a free point as it is", () => {
    const graph = graphWith([["a", 0, 0]]);

    expect(freeSpot(graph, { x: 100, y: 0 })).toEqual({ x: 100, y: 0 });
  });

  it("moves a new vertex next to the one it would cover", () => {
    const graph = graphWith([["a", 0, 0]]);

    const point = freeSpot(graph, { x: 10, y: 5 });

    expect(gap(point, { x: 0, y: 0 })).toBeCloseTo(MIN_VERTEX_DISTANCE);
  });

  it("finds a free place in a crowd", () => {
    const graph = graphWith([
      ["a", 0, -30],
      ["b", 0, 30],
      ["c", 40, 0],
    ]);

    const point = freeSpot(graph, { x: 10, y: 0 });

    for (const vertex of graph.vertices) {
      expect(gap(point, vertex)).toBeGreaterThanOrEqual(MIN_VERTEX_DISTANCE - 0.01);
    }
  });
});

describe("wouldOverlap", () => {
  it("tells whether moving vertices would cover the others", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 50, 0],
    ]);
    const a = graph.vertices[0].id;

    expect(wouldOverlap(graph, [a], 0, 0)).toBe(false);
    expect(wouldOverlap(graph, [a], 10, 0)).toBe(true);
    expect(wouldOverlap(graph, [a], -10, 0)).toBe(false);
  });
});

describe("mergePoint", () => {
  it("takes the middle of the merged vertices", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 100, 40],
      ["c", 400, 400],
    ]);
    const ids = graph.vertices.slice(0, 2).map((vertex) => vertex.id);

    expect(mergePoint(graph, ids)).toEqual({ x: 50, y: 20 });
  });

  it("steps aside when another vertex stands in the middle", () => {
    const graph = graphWith([
      ["a", 0, 0],
      ["b", 100, 0],
      ["c", 50, 0],
    ]);
    const ids = graph.vertices.slice(0, 2).map((vertex) => vertex.id);

    expect(gap(mergePoint(graph, ids), { x: 50, y: 0 })).toBeCloseTo(MIN_VERTEX_DISTANCE);
  });
});
