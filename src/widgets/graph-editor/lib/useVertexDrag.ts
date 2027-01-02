import { ref } from "vue";
import type { Graph, Vertex } from "@/entities/graph";
import type { Point } from "./geometry";
import { usePointerDrag } from "./usePointerDrag";
import { useVertexGlide } from "./useVertexGlide";

interface DragCallbacks {
  toWorld: (event: MouseEvent) => Point;
  limit: (point: Point) => Point;
  getGraph: () => Graph;
  getGroup: (vertexId: string) => string[];
  onStart: () => void;
  onMove: (graph: Graph) => void;
  adjust?: (position: Point, group: string[], free: boolean, draggedId: string) => Point;
  onEnd?: () => void;
}

export function useVertexDrag(callbacks: DragCallbacks) {
  const draggedVertexId = ref<string | null>(null);
  let grabOffset: Point = { x: 0, y: 0 };
  let group: string[] = [];
  const glide = useVertexGlide({ getGraph: callbacks.getGraph, onMove: callbacks.onMove });

  function letGo() {
    draggedVertexId.value = null;
    group = [];
    callbacks.onEnd?.();
  }

  const drag = usePointerDrag({
    onStart: callbacks.onStart,
    onMove: (event) => {
      if (draggedVertexId.value === null) {
        return;
      }
      const point = callbacks.toWorld(event);
      const wanted = { x: point.x - grabOffset.x, y: point.y - grabOffset.y };
      let position = callbacks.limit(wanted);
      if (callbacks.adjust !== undefined) {
        position = callbacks.adjust(position, group, event.altKey, draggedVertexId.value);
      }
      glide.moveTo(group, draggedVertexId.value, position, event.altKey);
    },
    onEnd: letGo,
    onCancel: letGo,
  });

  function startDrag(event: PointerEvent, vertex: Vertex) {
    glide.stop();
    const point = callbacks.toWorld(event);
    grabOffset = { x: point.x - vertex.x, y: point.y - vertex.y };
    draggedVertexId.value = vertex.id;
    group = callbacks.getGroup(vertex.id);
    drag.begin(event);
  }

  return {
    draggedVertexId: draggedVertexId,
    startDrag: startDrag,
    cancelDrag: drag.cancel,
    consumeClick: drag.consumeClick,
  };
}
