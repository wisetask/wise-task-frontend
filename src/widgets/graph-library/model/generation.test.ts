import { describe, expect, it } from "vitest";
import { fromBackendGraph } from "@/entities/graph";
import { arrangeGeneratedGraph, generationError } from "./generation";

describe("generationError", () => {
  it("accepts inclusive limits and an edgeless graph", () => {
    expect(generationError(1, 0, false)).toBe("");
    expect(generationError(100, 4950, false)).toBe("");
    expect(generationError(100, 9900, true)).toBe("");
  });

  it("validates integer counts and the direction-dependent edge limit", () => {
    expect(generationError(4, 7, false)).not.toBe("");
    expect(generationError(4, 7, true)).toBe("");
    expect(generationError(4, 13, true)).not.toBe("");
    expect(generationError(100, 9901, true)).not.toBe("");
    expect(generationError(0, 0, false)).not.toBe("");
    expect(generationError(101, 0, false)).not.toBe("");
    expect(generationError(1.5, 0, false)).not.toBe("");
    expect(generationError(4, 0.5, false)).not.toBe("");
    expect(generationError(4, -1, false)).not.toBe("");
    expect(generationError(4, NaN, false)).not.toBe("");
  });
});

function makeGraph(x: number, y: number, lastX: number) {
  return fromBackendGraph({
    isDirect: true,
    name: "Цикл",
    vertexList: [
      { id: 1, xCoordinate: x, yCoordinate: y },
      { id: 2, xCoordinate: x, yCoordinate: y },
      { id: 3, xCoordinate: lastX, yCoordinate: y },
    ],
    edgeList: [{ source: 1, target: 2 }],
  }).graph;
}

describe("arrangeGeneratedGraph", () => {
  it("places overlapping vertices on a circle and preserves the graph structure", () => {
    for (const coordinate of [0, 48]) {
      const graph = makeGraph(coordinate, coordinate, coordinate);
      const arranged = arrangeGeneratedGraph(graph);
      expect(arranged.name).toBe(graph.name);
      expect(arranged.isDirected).toBe(true);
      expect(arranged.edges).toEqual(graph.edges);
      expect(arranged.vertices.map((vertex) => vertex.id)).toEqual(["v1", "v2", "v3"]);
      const positions = new Set(arranged.vertices.map((vertex) => vertex.x + ":" + vertex.y));
      expect(positions.size).toBe(3);
      for (const vertex of arranged.vertices) {
        expect(Math.hypot(vertex.x, vertex.y)).toBeCloseTo(100 / Math.sqrt(3));
      }
      expect(graph.vertices[1].x).toBe(coordinate);
    }
  });

  it("leaves usable coordinates intact", () => {
    const graph = makeGraph(0, 0, 20);
    expect(arrangeGeneratedGraph(graph)).toBe(graph);
  });
});
