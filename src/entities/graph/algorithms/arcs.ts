import type { Edge, Graph } from "../model/types";
import { compareNames, nameOf } from "./trace";

export interface Arc {
  edge: Edge;
  to: string;
  weight: number;
}

export function hasWeights(graph: Graph): boolean {
  for (const edge of graph.edges) {
    if (edge.source !== edge.target && edge.weight !== 0) {
      return true;
    }
  }
  return false;
}

export function hasNegativeWeight(graph: Graph): boolean {
  for (const edge of graph.edges) {
    if (edge.source !== edge.target && edge.weight < 0) {
      return true;
    }
  }
  return false;
}

export function arcsFrom(graph: Graph, id: string, undirected: boolean): Arc[] {
  const plain = !hasWeights(graph);
  const both = undirected || !graph.isDirected;
  const arcs: Arc[] = [];
  for (const edge of graph.edges) {
    if (edge.source === edge.target) {
      continue;
    }
    let to = "";
    if (edge.source === id) {
      to = edge.target;
    } else if (both && edge.target === id) {
      to = edge.source;
    }
    if (to !== "") {
      arcs.push({ edge: edge, to: to, weight: plain ? 1 : edge.weight });
    }
  }
  arcs.sort((first, second) => compareNames(nameOf(graph, first.to), nameOf(graph, second.to)));
  return arcs;
}

export function weightOf(graph: Graph, edge: Edge): number {
  if (!hasWeights(graph)) {
    return 1;
  }
  return edge.weight;
}

export function weightNote(graph: Graph): string {
  if (hasWeights(graph)) {
    return "";
  }
  return " Весов у рёбер нет — каждое ребро считаем за 1.";
}
