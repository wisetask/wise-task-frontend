import { describe, expect, it } from "vitest";
import { addVertex, createEmptyGraph, moveVertex, type Graph } from "@/entities/graph";
import { MIN_VERTEX_DISTANCE } from "./collisions";
import { glideStep, needsGlide } from "./glide";
import type { Point } from "./geometry";

function graphWith(...points: [number, number][]): Graph {
  return points.reduce((graph, [x, y]) => addVertex(graph, x, y), createEmptyGraph(false));
}

function glideTo(graph: Graph, target: Point, steps: number): Point[] {
  const id = graph.vertices[0].id;
  const path: Point[] = [];
  let current = graph;
  for (let i = 0; i < steps; i++) {
    const point = glideStep(current, [id], id, target, 0.25);
    path.push(point);
    current = moveVertex(current, id, point.x, point.y);
  }
  return path;
}

describe("glide", () => {
  it("is needed only near another vertex", () => {
    const graph = graphWith([0, 0], [100, 0]);
    const [id] = graph.vertices.map((vertex) => vertex.id);

    expect(needsGlide(graph, [id], id, { x: 0, y: 50 })).toBe(false);
    expect(needsGlide(graph, [id], id, { x: 60, y: 0 })).toBe(true);
    expect(needsGlide(graph, [id], id, { x: 200, y: 0 })).toBe(true);
  });

  it("goes around a vertex to the opposite side without touching it", () => {
    const obstacle = { x: 100, y: 0 };
    const target = { x: 100 + MIN_VERTEX_DISTANCE, y: 0 };
    const graph = graphWith([100 - MIN_VERTEX_DISTANCE, 0], [obstacle.x, obstacle.y]);

    const path = glideTo(graph, target, 40);

    for (const point of path) {
      expect(Math.hypot(point.x - obstacle.x, point.y - obstacle.y)).toBeGreaterThan(
        MIN_VERTEX_DISTANCE - 0.1,
      );
    }
    expect(Math.max(...path.map((point) => Math.abs(point.y)))).toBeGreaterThan(
      MIN_VERTEX_DISTANCE * 0.8,
    );
    const last = path[path.length - 1];
    expect(Math.hypot(last.x - target.x, last.y - target.y)).toBeLessThan(0.5);
  });

  it("goes straight when nothing is in the way", () => {
    const graph = graphWith([0, 0], [500, 500]);

    expect(glideTo(graph, { x: 40, y: 20 }, 1)).toEqual([{ x: 10, y: 5 }]);
  });

  it("carries a group around by the vertex that meets the obstacle", () => {
    const graph = graphWith([0, 0], [0, 100], [80, 100]);
    const [first, second, third] = graph.vertices;

    const point = glideStep(graph, [first.id, second.id], first.id, { x: 160, y: 0 }, 0.3);
    const moved = { x: second.x + point.x, y: second.y + point.y };

    expect(Math.hypot(moved.x - third.x, moved.y - third.y)).toBeGreaterThan(
      MIN_VERTEX_DISTANCE - 0.1,
    );
    expect(point.y).not.toBe(0);
  });

  it("does not turn faster than allowed", () => {
    const graph = graphWith([100 - MIN_VERTEX_DISTANCE, 0], [100, 0]);
    const [first] = graph.vertices;

    const point = glideStep(graph, [first.id], first.id, { x: 160, y: 5 }, 0.9, 0.2);

    expect(Math.hypot(point.x - first.x, point.y - first.y)).toBeLessThan(
      MIN_VERTEX_DISTANCE * 0.25,
    );
  });
});
