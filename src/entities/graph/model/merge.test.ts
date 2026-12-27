import { describe, expect, it } from "vitest";
import { mergeVertices } from "./merge";
import { addEdge, addVertex, createEmptyGraph, updateEdge } from "./operations";
import type { Graph } from "./types";

const PLACE = { x: 50, y: 60 };

function graphOf(isDirected: boolean, count: number, pairs: [number, number][]): Graph {
  let graph = createEmptyGraph(isDirected);
  for (let i = 0; i < count; i++) {
    graph = addVertex(graph, i * 100, 0);
  }
  return pairs.reduce(
    (result, [from, to]) =>
      addEdge(result, result.vertices[from - 1].id, result.vertices[to - 1].id),
    graph,
  );
}

function ids(graph: Graph, ...numbers: number[]): string[] {
  return numbers.map((number) => graph.vertices[number - 1].id);
}

function pairsOf(graph: Graph): string[] {
  const labelOf = (id: string) => graph.vertices.find((vertex) => vertex.id === id)?.label;
  return graph.edges.map((edge) => `${labelOf(edge.source)}-${labelOf(edge.target)}`);
}

describe("mergeVertices", () => {
  it("contracts an edge: the ends become one vertex and the edge disappears", () => {
    const graph = graphOf(false, 4, [
      [1, 2],
      [1, 3],
      [2, 4],
    ]);

    const result = mergeVertices(graph, ids(graph, 1, 2), PLACE);

    expect(result.vertices.map((vertex) => vertex.label)).toEqual(["1", "3", "4"]);
    expect(result.vertices[0]).toMatchObject(PLACE);
    expect(pairsOf(result)).toEqual(["1-3", "1-4"]);
  });

  it("collapses parallel edges into the first one", () => {
    const triangle = graphOf(false, 3, [
      [1, 2],
      [1, 3],
      [3, 2],
    ]);
    const graph = updateEdge(triangle, triangle.edges[1].id, { label: "a", weight: 7 });

    const result = mergeVertices(graph, ids(graph, 1, 2), PLACE);

    expect(pairsOf(result)).toEqual(["1-3"]);
    expect(result.edges[0]).toMatchObject({ label: "a", weight: 7 });
  });

  it("keeps opposite arcs apart in a directed graph and collapses the same ones", () => {
    const graph = graphOf(true, 3, [
      [1, 2],
      [1, 3],
      [3, 2],
      [2, 3],
    ]);

    expect(pairsOf(mergeVertices(graph, ids(graph, 1, 2), PLACE))).toEqual(["1-3", "3-1"]);
  });

  it("keeps one loop when merged vertices had loops", () => {
    const graph = graphOf(false, 2, [
      [1, 1],
      [2, 2],
      [1, 2],
    ]);

    expect(pairsOf(mergeVertices(graph, ids(graph, 1, 2), PLACE))).toEqual(["1-1"]);
  });

  it("merges a group and keeps the first chosen vertex", () => {
    const graph = graphOf(false, 4, [
      [1, 4],
      [2, 4],
      [3, 4],
    ]);

    const result = mergeVertices(graph, ids(graph, 3, 1, 2), PLACE);

    expect(result.vertices.map((vertex) => vertex.label)).toEqual(["3", "4"]);
    expect(pairsOf(result)).toEqual(["3-4"]);
  });

  it("does nothing for one vertex, unknown ids or repeats", () => {
    const graph = graphOf(false, 2, [[1, 2]]);
    const [first] = ids(graph, 1);

    expect(mergeVertices(graph, [first], PLACE)).toBe(graph);
    expect(mergeVertices(graph, [first, "missing"], PLACE)).toBe(graph);
    expect(mergeVertices(graph, [first, first], PLACE)).toBe(graph);
  });
});
