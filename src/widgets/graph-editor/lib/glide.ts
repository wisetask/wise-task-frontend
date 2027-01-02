import { findVertex, type Graph, type Vertex } from "@/entities/graph";
import { keepApart, MIN_VERTEX_DISTANCE } from "./collisions";
import type { Point } from "./geometry";

const TOUCH_GAP = 1;
const CROSS_DEPTH = 0.5;

interface Contact {
  vertex: Vertex;
  obstacle: Vertex;
}

function distanceToPath(center: Point, from: Point, dx: number, dy: number): number {
  const length = dx * dx + dy * dy;
  const along = length === 0 ? 0 : ((center.x - from.x) * dx + (center.y - from.y) * dy) / length;
  const share = Math.min(1, Math.max(0, along));
  return Math.hypot(from.x + dx * share - center.x, from.y + dy * share - center.y);
}

function pairsOf(graph: Graph, movingIds: string[]): Contact[] {
  const moving = graph.vertices.filter((vertex) => movingIds.includes(vertex.id));
  const still = graph.vertices.filter((vertex) => !movingIds.includes(vertex.id));
  return moving.flatMap((vertex) => still.map((obstacle) => ({ vertex, obstacle })));
}

export function needsGlide(
  graph: Graph,
  movingIds: string[],
  draggedId: string,
  target: Point,
): boolean {
  const dragged = findVertex(graph, draggedId);
  if (dragged === undefined) {
    return false;
  }
  const dx = target.x - dragged.x;
  const dy = target.y - dragged.y;
  return pairsOf(graph, movingIds).some(
    ({ vertex, obstacle }) =>
      distanceToPath(obstacle, vertex, dx, dy) < MIN_VERTEX_DISTANCE + TOUCH_GAP,
  );
}

function turnBetween(from: number, to: number): number {
  const turn = (to - from) % (Math.PI * 2);
  if (turn > Math.PI) {
    return turn - Math.PI * 2;
  }
  return turn < -Math.PI ? turn + Math.PI * 2 : turn;
}

function goAround(
  { vertex, obstacle }: Contact,
  dx: number,
  dy: number,
  wantedShare: number,
  maxTurn: number,
): Point {
  const from = { x: vertex.x - obstacle.x, y: vertex.y - obstacle.y };
  const to = { x: from.x + dx, y: from.y + dy };
  const startAngle = Math.atan2(from.y, from.x);
  const turn = turnBetween(startAngle, Math.atan2(to.y, to.x));
  const share = Math.min(wantedShare, turn === 0 ? 1 : maxTurn / Math.abs(turn));
  const angle = startAngle + turn * share;
  const startRadius = Math.max(Math.hypot(from.x, from.y), MIN_VERTEX_DISTANCE);
  const endRadius = Math.max(Math.hypot(to.x, to.y), MIN_VERTEX_DISTANCE);
  const radius = startRadius + (endRadius - startRadius) * share;
  return { x: Math.cos(angle) * radius - from.x, y: Math.sin(angle) * radius - from.y };
}

export function glideStep(
  graph: Graph,
  movingIds: string[],
  draggedId: string,
  target: Point,
  share: number,
  maxTurn = Infinity,
): Point {
  const dragged = findVertex(graph, draggedId);
  if (dragged === undefined) {
    return target;
  }
  const dx = target.x - dragged.x;
  const dy = target.y - dragged.y;
  const crossed = pairsOf(graph, movingIds)
    .filter(
      ({ vertex, obstacle }) =>
        distanceToPath(obstacle, vertex, dx, dy) < MIN_VERTEX_DISTANCE - CROSS_DEPTH,
    )
    .sort(
      (first, second) =>
        Math.hypot(first.vertex.x - first.obstacle.x, first.vertex.y - first.obstacle.y) -
        Math.hypot(second.vertex.x - second.obstacle.x, second.vertex.y - second.obstacle.y),
    );
  const step =
    crossed.length === 0
      ? { x: dx * share, y: dy * share }
      : goAround(crossed[0], dx, dy, share, maxTurn);
  return keepApart(graph, movingIds, draggedId, { x: dragged.x + step.x, y: dragged.y + step.y });
}
