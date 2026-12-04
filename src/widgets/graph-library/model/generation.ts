import type { Graph } from "@/entities/graph";
import { layoutCircle } from "@/features/graph-normalize";

export const MAX_GENERATED_VERTICES = 100;

export function maxGeneratedEdges(vertices: number, directed: boolean): number {
  const directedLimit = vertices * (vertices - 1);
  if (directed) {
    return directedLimit;
  }
  return directedLimit / 2;
}

export function generationError(vertices: number, edges: number, directed: boolean): string {
  if (!Number.isInteger(vertices) || vertices < 1 || vertices > MAX_GENERATED_VERTICES) {
    return "Введите целое число вершин от 1 до " + MAX_GENERATED_VERTICES + ".";
  }
  const limit = maxGeneratedEdges(vertices, directed);
  if (!Number.isInteger(edges) || edges < 0 || edges > limit) {
    return "Введите целое число рёбер от 0 до " + limit + ".";
  }
  return "";
}

export function arrangeGeneratedGraph(graph: Graph): Graph {
  if (graph.vertices.length < 2) {
    return graph;
  }
  const first = graph.vertices[0];
  if (graph.vertices.every((vertex) => vertex.x === first.x && vertex.y === first.y)) {
    return layoutCircle(graph);
  }
  return graph;
}
