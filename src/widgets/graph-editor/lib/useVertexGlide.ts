import { onBeforeUnmount } from "vue";
import { findVertex, moveVertices, type Graph } from "@/entities/graph";
import { motionAllowed } from "@/shared/lib/motion";
import type { Point } from "./geometry";
import { glideStep, needsGlide } from "./glide";

const GLIDE_TIME = 55;
const TURN_SPEED = 0.013;
const CATCH_UP = 0.88;
const ARRIVED = 0.4;
const MAX_FRAME = 40;
const MAX_WAIT = 500;

interface GlideCallbacks {
  getGraph: () => Graph;
  onMove: (graph: Graph) => void;
}

interface Glide {
  vertexIds: string[];
  draggedId: string;
  target: Point;
  aimedAt: number;
  slowness: number;
  frameAt: number;
  shown: Point | null;
}

export function useVertexGlide(callbacks: GlideCallbacks) {
  let glide: Glide | null = null;
  let frame = 0;

  function place(vertexIds: string[], draggedId: string, point: Point) {
    const graph = callbacks.getGraph();
    const vertex = findVertex(graph, draggedId);
    if (vertex !== undefined) {
      callbacks.onMove(moveVertices(graph, vertexIds, point.x - vertex.x, point.y - vertex.y));
    }
  }

  function stop() {
    window.cancelAnimationFrame(frame);
    glide = null;
  }

  function step(now: number) {
    if (glide === null) {
      return;
    }
    const { vertexIds, draggedId, target, shown } = glide;
    const graph = callbacks.getGraph();
    const vertex = findVertex(graph, draggedId);
    const movedByOthers =
      vertex !== undefined &&
      shown !== null &&
      Math.hypot(vertex.x - shown.x, vertex.y - shown.y) > ARRIVED;
    if (vertex === undefined || movedByOthers) {
      stop();
      return;
    }

    const elapsed = Math.min(MAX_FRAME, Math.max(1, now - glide.frameAt));
    glide.frameAt = now;
    if (!needsGlide(graph, vertexIds, draggedId, target)) {
      glide.slowness *= CATCH_UP;
    }
    const share = 1 - Math.exp(-elapsed / glide.slowness);
    const next = glideStep(graph, vertexIds, draggedId, target, share, elapsed * TURN_SPEED);
    const arrived = Math.hypot(target.x - next.x, target.y - next.y) < ARRIVED;
    if (arrived || now - glide.aimedAt > MAX_WAIT) {
      stop();
      place(vertexIds, draggedId, target);
      return;
    }
    glide.shown = next;
    place(vertexIds, draggedId, next);
    frame = window.requestAnimationFrame(step);
  }

  function moveTo(vertexIds: string[], draggedId: string, target: Point, instantly: boolean) {
    const canGlide =
      !instantly &&
      motionAllowed() &&
      (glide !== null || needsGlide(callbacks.getGraph(), vertexIds, draggedId, target));
    if (!canGlide) {
      stop();
      place(vertexIds, draggedId, target);
      return;
    }
    const now = performance.now();
    if (glide !== null) {
      glide.target = target;
      glide.aimedAt = now;
      return;
    }
    glide = {
      vertexIds,
      draggedId,
      target,
      aimedAt: now,
      slowness: GLIDE_TIME,
      frameAt: now,
      shown: null,
    };
    frame = window.requestAnimationFrame(step);
  }

  onBeforeUnmount(stop);

  return { moveTo, stop };
}
