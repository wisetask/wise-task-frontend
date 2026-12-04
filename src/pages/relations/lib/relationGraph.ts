import type { Edge, Graph, Vertex } from "@/entities/graph";
import type { Matrix, RelationKind } from "@/entities/relation";

export const CIRCLE_RADIUS = 140;

export interface PathSelection {
  vertexIds: string[];
  edgeIds: string[];
}

export function vertexId(index: number): string {
  return "v" + index;
}

export function edgeId(from: number, to: number, kind: RelationKind): string {
  if (kind === "symmetric" && to < from) {
    return "e" + to + "-" + from;
  }
  return "e" + from + "-" + to;
}

function makeVertex(index: number, size: number): Vertex {
  const angle = (2 * Math.PI * index) / size - Math.PI / 2;
  return {
    id: vertexId(index),
    label: String(index + 1),
    x: CIRCLE_RADIUS * Math.cos(angle),
    y: CIRCLE_RADIUS * Math.sin(angle),
    color: "GRAY",
    weight: 0,
  };
}

function makeEdge(from: number, to: number, kind: RelationKind): Edge {
  return {
    id: edgeId(from, to, kind),
    source: vertexId(from),
    target: vertexId(to),
    label: "",
    color: "GRAY",
    weight: 0,
  };
}

export function relationToGraph(matrix: Matrix, kind: RelationKind): Graph {
  const size = matrix.length;
  const isSymmetric = kind === "symmetric";

  const vertices: Vertex[] = [];
  for (let i = 0; i < size; i++) {
    vertices.push(makeVertex(i, size));
  }

  const edges: Edge[] = [];
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      if (isSymmetric) {
        if (j < i) {
          continue;
        }
        if (matrix[i][j] === 0 && matrix[j][i] === 0) {
          continue;
        }
      } else if (matrix[i][j] === 0) {
        continue;
      }
      edges.push(makeEdge(i, j, kind));
    }
  }

  return { name: "", isDirected: !isSymmetric, vertices: vertices, edges: edges };
}

function addUnique(list: string[], id: string) {
  if (!list.includes(id)) {
    list.push(id);
  }
}

export function pathSelection(paths: number[][], kind: RelationKind): PathSelection {
  const vertexIds: string[] = [];
  const edgeIds: string[] = [];
  for (const path of paths) {
    for (let i = 0; i < path.length; i++) {
      addUnique(vertexIds, vertexId(path[i]));
      if (i + 1 < path.length) {
        addUnique(edgeIds, edgeId(path[i], path[i + 1], kind));
      }
    }
  }
  return { vertexIds: vertexIds, edgeIds: edgeIds };
}

export function cutPaths(paths: number[][], edgeCount: number): number[][] {
  const result: number[][] = [];
  for (const path of paths) {
    result.push(path.slice(0, edgeCount + 1));
  }
  return result;
}

export function pairSelection(
  matrix: Matrix,
  row: number,
  col: number,
  kind: RelationKind,
): PathSelection {
  const vertexIds = [vertexId(row)];
  addUnique(vertexIds, vertexId(col));
  const edgeIds: string[] = [];
  if (matrix[row][col] !== 0) {
    edgeIds.push(edgeId(row, col, kind));
  }
  return { vertexIds: vertexIds, edgeIds: edgeIds };
}
