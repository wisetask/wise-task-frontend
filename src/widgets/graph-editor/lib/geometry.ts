import {
  findVertex,
  hasEdge,
  type Edge,
  type EdgeArc,
  type Graph,
  type GraphColor,
  type Vertex,
} from "@/entities/graph";
import { arcPath, arcPoints, arcTop } from "./arc";
import { edgeText } from "./labels";

export const VERTEX_RADIUS = 18;
export const PAIR_BEND = 18;

export interface Point {
  x: number;
  y: number;
}

export interface EdgeShape {
  id: string;
  path: string;
  color: GraphColor;
  text: string;
  labelX: number;
  labelY: number;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function formatPoint(point: Point): string {
  return round(point.x) + " " + round(point.y);
}

function distance(from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function stepTowards(from: Point, to: Point, length: number): Point {
  const total = distance(from, to);
  if (total === 0) {
    return { x: from.x, y: from.y };
  }
  return {
    x: from.x + ((to.x - from.x) / total) * length,
    y: from.y + ((to.y - from.y) / total) * length,
  };
}

export function straightEdgePath(source: Point, target: Point, radius: number): string {
  if (distance(source, target) <= radius * 2) {
    return "";
  }
  const start = stepTowards(source, target, radius);
  const end = stepTowards(target, source, radius);
  return "M " + formatPoint(start) + " L " + formatPoint(end);
}

export function loopPath(center: Point, radius: number): string {
  const start = {
    x: center.x - radius * 0.5,
    y: center.y - radius * 0.866,
  };
  const end = {
    x: center.x + radius * 0.5,
    y: center.y - radius * 0.866,
  };
  const firstControl = {
    x: center.x - radius * 1.6,
    y: center.y - radius * 3.2,
  };
  const secondControl = {
    x: center.x + radius * 1.6,
    y: center.y - radius * 3.2,
  };
  return (
    "M " +
    formatPoint(start) +
    " C " +
    formatPoint(firstControl) +
    " " +
    formatPoint(secondControl) +
    " " +
    formatPoint(end)
  );
}

export function loopLabelPoint(center: Point, radius: number): Point {
  return {
    x: round(center.x),
    y: round(center.y - radius * 2.6 - 8),
  };
}

export function edgeArc(graph: Graph, edge: Edge): EdgeArc {
  if (edge.bend !== undefined) {
    return { bend: edge.bend, lean: edge.lean ?? 0 };
  }
  const hasPair =
    graph.isDirected && edge.source !== edge.target && hasEdge(graph, edge.target, edge.source);
  return { bend: hasPair ? PAIR_BEND : 0, lean: 0 };
}

export function edgeMiddle(source: Point, target: Point, arc: EdgeArc): Point {
  const { x, y } = arcTop(source, target, arc);
  return { x: round(x), y: round(y) };
}

export function graphPoints(graph: Graph): Point[] {
  const bent = graph.edges.flatMap((edge) => {
    const source = findVertex(graph, edge.source);
    const target = findVertex(graph, edge.target);
    if (edge.bend === undefined || !source || !target || source === target) {
      return [];
    }
    return arcPoints(source, target, edgeArc(graph, edge));
  });
  return [...graph.vertices, ...bent];
}

export function buildEdgeShapes(graph: Graph, radius: number): EdgeShape[] {
  const shapes: EdgeShape[] = [];
  const vertices = new Map(graph.vertices.map((vertex) => [vertex.id, vertex]));
  for (const edge of graph.edges) {
    const source = vertices.get(edge.source);
    const target = vertices.get(edge.target);
    if (!source || !target) {
      continue;
    }
    let path: string;
    let labelPoint: Point;
    if (source.id === target.id) {
      path = loopPath(source, radius);
      labelPoint = loopLabelPoint(source, radius);
    } else {
      const arc = edgeArc(graph, edge);
      path =
        arc.bend === 0
          ? straightEdgePath(source, target, radius)
          : arcPath(source, target, radius, arc);
      labelPoint = edgeMiddle(source, target, arc);
    }
    if (path !== "") {
      shapes.push({
        id: edge.id,
        path: path,
        color: edge.color,
        text: edgeText(edge),
        labelX: labelPoint.x,
        labelY: labelPoint.y,
      });
    }
  }
  return shapes;
}

export function vertexAt(graph: Graph, point: Point, radius: number): Vertex | null {
  let found: Vertex | null = null;
  for (const vertex of graph.vertices) {
    if (distance(vertex, point) <= radius) {
      found = vertex;
    }
  }
  return found;
}
