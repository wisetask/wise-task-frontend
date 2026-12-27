import { findVertex, type Graph, type Vertex } from "@/entities/graph";
import { VERTEX_RADIUS, type Point } from "./geometry";

export const VERTEX_GAP = 6;
export const MIN_VERTEX_DISTANCE = VERTEX_RADIUS * 2 + VERTEX_GAP;
const PUSH_ROUNDS = 6;
const SEARCH_STEPS = 12;
const TOLERANCE = 0.01;
const SPOT_DIRECTIONS = 12;
const SPOT_RINGS = 8;

interface Shift {
  dx: number;
  dy: number;
}

function overlaps(moving: Vertex[], still: Vertex[], shift: Shift, minDistance: number): boolean {
  return moving.some((vertex) =>
    still.some(
      (other) =>
        Math.hypot(vertex.x + shift.dx - other.x, vertex.y + shift.dy - other.y) <
        minDistance - TOLERANCE,
    ),
  );
}

function pushOut(moving: Vertex[], still: Vertex[], wanted: Shift, minDistance: number): Shift {
  let { dx, dy } = wanted;
  for (let round = 0; round < PUSH_ROUNDS; round++) {
    let pushed = false;
    for (const vertex of moving) {
      for (const other of still) {
        const awayX = vertex.x + dx - other.x;
        const awayY = vertex.y + dy - other.y;
        const distance = Math.hypot(awayX, awayY);
        if (distance >= minDistance) {
          continue;
        }
        const [unitX, unitY] = distance > 0 ? [awayX / distance, awayY / distance] : [1, 0];
        dx += unitX * (minDistance - distance);
        dy += unitY * (minDistance - distance);
        pushed = true;
      }
    }
    if (!pushed) {
      break;
    }
  }
  return { dx, dy };
}

function lastFreeShift(
  moving: Vertex[],
  still: Vertex[],
  wanted: Shift,
  minDistance: number,
): Shift {
  let free = 0;
  let blocked = 1;
  for (let step = 0; step < SEARCH_STEPS; step++) {
    const middle = (free + blocked) / 2;
    const shift = { dx: wanted.dx * middle, dy: wanted.dy * middle };
    if (overlaps(moving, still, shift, minDistance)) {
      blocked = middle;
    } else {
      free = middle;
    }
  }
  return { dx: wanted.dx * free, dy: wanted.dy * free };
}

export function keepApart(
  graph: Graph,
  movingIds: string[],
  draggedId: string,
  wanted: Point,
  minDistance: number = MIN_VERTEX_DISTANCE,
): Point {
  const dragged = findVertex(graph, draggedId);
  if (dragged === undefined) {
    return wanted;
  }
  const moving = graph.vertices.filter((vertex) => movingIds.includes(vertex.id));
  const still = graph.vertices.filter((vertex) => !movingIds.includes(vertex.id));
  const wantedShift = { dx: wanted.x - dragged.x, dy: wanted.y - dragged.y };
  let shift = pushOut(moving, still, wantedShift, minDistance);
  if (overlaps(moving, still, shift, minDistance)) {
    const startsFree = !overlaps(moving, still, { dx: 0, dy: 0 }, minDistance);
    shift = startsFree ? lastFreeShift(moving, still, wantedShift, minDistance) : wantedShift;
  }
  return { x: dragged.x + shift.dx, y: dragged.y + shift.dy };
}

export function wouldOverlap(
  graph: Graph,
  movingIds: string[],
  dx: number,
  dy: number,
  minDistance: number = MIN_VERTEX_DISTANCE,
): boolean {
  const moving = graph.vertices.filter((vertex) => movingIds.includes(vertex.id));
  const still = graph.vertices.filter((vertex) => !movingIds.includes(vertex.id));
  return overlaps(moving, still, { dx, dy }, minDistance);
}

function isFree(graph: Graph, point: Point, minDistance: number): boolean {
  return graph.vertices.every(
    (vertex) => Math.hypot(point.x - vertex.x, point.y - vertex.y) >= minDistance - TOLERANCE,
  );
}

export function freeSpot(
  graph: Graph,
  wanted: Point,
  minDistance: number = MIN_VERTEX_DISTANCE,
): Point {
  if (isFree(graph, wanted, minDistance)) {
    return wanted;
  }
  const ghost: Vertex = { id: "", label: "", x: wanted.x, y: wanted.y, color: "GRAY", weight: 0 };
  const pushed = pushOut([ghost], graph.vertices, { dx: 0, dy: 0 }, minDistance);
  const nearest = { x: wanted.x + pushed.dx, y: wanted.y + pushed.dy };
  if (isFree(graph, nearest, minDistance)) {
    return nearest;
  }
  for (let ring = 1; ring <= SPOT_RINGS; ring++) {
    const radius = (ring * minDistance) / 2;
    for (let direction = 0; direction < SPOT_DIRECTIONS; direction++) {
      const angle = (direction / SPOT_DIRECTIONS) * Math.PI * 2;
      const point = {
        x: wanted.x + Math.cos(angle) * radius,
        y: wanted.y + Math.sin(angle) * radius,
      };
      if (isFree(graph, point, minDistance)) {
        return point;
      }
    }
  }
  return wanted;
}

export function mergePoint(graph: Graph, vertexIds: string[]): Point {
  const merged = graph.vertices.filter((vertex) => vertexIds.includes(vertex.id));
  if (merged.length === 0) {
    return { x: 0, y: 0 };
  }
  const middle = {
    x: Math.round(merged.reduce((sum, vertex) => sum + vertex.x, 0) / merged.length),
    y: Math.round(merged.reduce((sum, vertex) => sum + vertex.y, 0) / merged.length),
  };
  const others = graph.vertices.filter((vertex) => !vertexIds.includes(vertex.id));
  return freeSpot({ ...graph, vertices: others }, middle);
}
