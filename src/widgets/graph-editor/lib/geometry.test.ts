import { describe, expect, it } from "vitest";
import { addEdge, addVertex, bendEdge, createEmptyGraph } from "@/entities/graph";
import {
  buildEdgeShapes,
  edgeMiddle,
  graphPoints,
  loopLabelPoint,
  loopPath,
  straightEdgePath,
  vertexAt,
} from "./geometry";

describe("graph canvas geometry", () => {
  it("draws a straight edge from circle border to circle border", () => {
    const path = straightEdgePath({ x: 0, y: 0 }, { x: 100, y: 0 }, 10);
    expect(path).toBe("M 10 0 L 90 0");
  });

  it("hides an edge when the vertices overlap", () => {
    expect(straightEdgePath({ x: 0, y: 0 }, { x: 15, y: 0 }, 10)).toBe("");
  });

  it("draws a loop above the vertex", () => {
    const path = loopPath({ x: 100, y: 100 }, 20);
    expect(path).toBe("M 90 82.7 C 68 36 132 36 110 82.7");
  });

  it("picks the right shape for each edge", () => {
    let graph = createEmptyGraph(true);
    graph = addVertex(graph, 0, 0);
    graph = addVertex(graph, 100, 0);
    graph = addVertex(graph, 0, 100);
    const a = graph.vertices[0].id;
    const b = graph.vertices[1].id;
    const c = graph.vertices[2].id;
    graph = addEdge(graph, a, b);
    graph = addEdge(graph, b, a);
    graph = addEdge(graph, a, c);
    graph = addEdge(graph, c, c);
    const shapes = buildEdgeShapes(graph, 10);
    expect(shapes.length).toBe(4);
    expect(shapes[0].path).toContain("A");
    expect(shapes[1].path).toContain("A");
    expect(shapes[2].path).toContain("L");
    expect(shapes[3].path).toContain("C");
  });

  it("does not curve edges in an undirected graph", () => {
    let graph = createEmptyGraph(false);
    graph = addVertex(graph, 0, 0);
    graph = addVertex(graph, 100, 0);
    graph = addEdge(graph, graph.vertices[0].id, graph.vertices[1].id);
    const shapes = buildEdgeShapes(graph, 10);
    expect(shapes[0].path).toContain("L");
  });

  it("puts edge labels in the middle of the line, the curve and above the loop", () => {
    expect(edgeMiddle({ x: 0, y: 0 }, { x: 100, y: 40 }, { bend: 0, lean: 0 })).toEqual({
      x: 50,
      y: 20,
    });
    expect(edgeMiddle({ x: 0, y: 0 }, { x: 100, y: 0 }, { bend: 20, lean: 0 })).toEqual({
      x: 50,
      y: 20,
    });
    expect(loopLabelPoint({ x: 100, y: 100 }, 20)).toEqual({ x: 100, y: 40 });
  });

  it("finds the vertex under a point", () => {
    let graph = createEmptyGraph(false);
    graph = addVertex(graph, 100, 100);
    graph = addVertex(graph, 110, 100);
    graph = addVertex(graph, 300, 300);
    expect(vertexAt(graph, { x: 300, y: 310 }, 18)).toBe(graph.vertices[2]);
    expect(vertexAt(graph, { x: 105, y: 100 }, 18)).toBe(graph.vertices[1]);
    expect(vertexAt(graph, { x: 200, y: 200 }, 18)).toBeNull();
  });

  it("draws a bent edge as an arc with the label on its top", () => {
    let graph = createEmptyGraph(false);
    graph = addVertex(graph, 0, 0);
    graph = addVertex(graph, 100, 0);
    graph = addEdge(graph, graph.vertices[0].id, graph.vertices[1].id);
    graph = bendEdge(graph, graph.edges[0].id, { bend: -40, lean: 0 });

    const [shape] = buildEdgeShapes(graph, 10);

    expect(shape.path).toContain("A");
    expect(shape).toMatchObject({ labelX: 50, labelY: -40 });
    expect(Math.min(...graphPoints(graph).map((point) => point.y))).toBeCloseTo(-40);
  });

  it("counts only vertices when no edge was bent by hand", () => {
    let graph = createEmptyGraph(true);
    graph = addVertex(graph, 0, 0);
    graph = addVertex(graph, 100, 0);
    const [first, second] = graph.vertices;
    graph = addEdge(graph, first.id, second.id);
    graph = addEdge(graph, second.id, first.id);

    expect(graphPoints(graph)).toEqual(graph.vertices);
  });
});
