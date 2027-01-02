import { ref } from "vue";
import {
  bendEdge,
  findEdge,
  findVertex,
  type Edge,
  type Graph,
  type Vertex,
} from "@/entities/graph";
import { grabArc, pullArc, settleArc, type ArcGrab } from "./arc";
import { edgeArc, type Point } from "./geometry";
import { usePointerDrag } from "./usePointerDrag";

interface EdgeBendCallbacks {
  toWorld: (event: MouseEvent) => Point;
  getGraph: () => Graph;
  onStart: (edgeId: string) => void;
  onMove: (graph: Graph) => void;
}

interface EdgeEnds {
  edge: Edge;
  source: Vertex;
  target: Vertex;
}

function endsOf(graph: Graph, edgeId: string): EdgeEnds | null {
  const edge = findEdge(graph, edgeId);
  const source = edge && findVertex(graph, edge.source);
  const target = edge && findVertex(graph, edge.target);
  if (!edge || !source || !target || source === target) {
    return null;
  }
  return { edge, source, target };
}

export function useEdgeBend(callbacks: EdgeBendCallbacks) {
  const bentEdgeId = ref<string | null>(null);
  let grab: ArcGrab | null = null;

  function letGo() {
    bentEdgeId.value = null;
    grab = null;
  }

  const drag = usePointerDrag({
    onStart: () => {
      if (bentEdgeId.value !== null) {
        callbacks.onStart(bentEdgeId.value);
      }
    },
    onMove: (event) => {
      const graph = callbacks.getGraph();
      const ends = bentEdgeId.value === null ? null : endsOf(graph, bentEdgeId.value);
      if (ends === null || grab === null) {
        return;
      }
      const pulled = pullArc(ends.source, ends.target, grab, callbacks.toWorld(event));
      callbacks.onMove(bendEdge(graph, ends.edge.id, settleArc(pulled)));
    },
    onEnd: letGo,
    onCancel: letGo,
  });

  function startBend(event: PointerEvent, edgeId: string) {
    const graph = callbacks.getGraph();
    const ends = endsOf(graph, edgeId);
    if (ends === null) {
      return;
    }
    const { edge, source, target } = ends;
    grab = grabArc(source, target, edgeArc(graph, edge), callbacks.toWorld(event));
    bentEdgeId.value = edgeId;
    drag.begin(event);
  }

  return { bentEdgeId, startBend, cancel: drag.cancel, consumeClick: drag.consumeClick };
}
