import { ref } from "vue";
import { bendEdge, findEdge, findVertex, type Graph } from "@/entities/graph";
import { bendThrough, settleBend } from "./arc";
import { edgeBend, type Point } from "./geometry";
import { usePointerDrag } from "./usePointerDrag";

interface EdgeBendCallbacks {
  toWorld: (event: MouseEvent) => Point;
  getGraph: () => Graph;
  onStart: (edgeId: string) => void;
  onMove: (graph: Graph) => void;
}

export function useEdgeBend(callbacks: EdgeBendCallbacks) {
  const bentEdgeId = ref<string | null>(null);
  let grabOffset = 0;

  function bendUnder(edgeId: string, event: MouseEvent): number | null {
    const graph = callbacks.getGraph();
    const edge = findEdge(graph, edgeId);
    const source = edge && findVertex(graph, edge.source);
    const target = edge && findVertex(graph, edge.target);
    if (!source || !target || source === target) {
      return null;
    }
    return bendThrough(source, target, callbacks.toWorld(event));
  }

  const drag = usePointerDrag({
    onStart: () => {
      if (bentEdgeId.value !== null) {
        callbacks.onStart(bentEdgeId.value);
      }
    },
    onMove: (event) => {
      if (bentEdgeId.value === null) {
        return;
      }
      const bend = bendUnder(bentEdgeId.value, event);
      if (bend !== null) {
        const settled = settleBend(bend + grabOffset);
        callbacks.onMove(bendEdge(callbacks.getGraph(), bentEdgeId.value, settled));
      }
    },
    onEnd: () => {
      bentEdgeId.value = null;
    },
  });

  function startBend(event: PointerEvent, edgeId: string) {
    const graph = callbacks.getGraph();
    const edge = findEdge(graph, edgeId);
    const bend = bendUnder(edgeId, event);
    if (edge === undefined || bend === null) {
      return;
    }
    grabOffset = edgeBend(graph, edge) - bend;
    bentEdgeId.value = edgeId;
    drag.begin(event);
  }

  return { bentEdgeId, startBend, consumeClick: drag.consumeClick };
}
