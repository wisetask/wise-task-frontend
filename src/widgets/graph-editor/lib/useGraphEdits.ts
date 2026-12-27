import {
  addEdge,
  addVertex,
  bendEdge,
  findEdge,
  findVertex,
  mergeVertices,
  moveVertices,
  removeEdge,
  removeVertex,
  updateEdge,
  updateVertex,
  type Graph,
  type GraphColor,
} from "@/entities/graph";
import { pasteClipboard, type GraphClipboard } from "./clipboard";
import { newArcBend } from "./arc";
import { freeSpot, mergePoint, wouldOverlap } from "./collisions";
import type { MenuTarget } from "./contextMenu";
import type { RenameTarget } from "./rename";
import { layoutGraph, type LayoutKind } from "./layout";
import type { Point } from "./geometry";
import {
  isSelectionValid,
  paintSelected,
  removeSelected,
  selectAll,
  selectedIds,
  type GraphSelection,
} from "./selection";

interface GraphEditsOptions {
  getGraph: () => Graph;
  getSelection: () => GraphSelection | null;
  onChange: (before: Graph, after: Graph) => void;
  onMove: (after: Graph) => void;
  onSelect: (selection: GraphSelection | null) => void;
}

export function useGraphEdits(options: GraphEditsOptions) {
  function apply(newGraph: Graph) {
    const graph = options.getGraph();
    if (newGraph === graph) {
      return;
    }
    options.onChange(graph, newGraph);
    const selection = options.getSelection();
    if (selection !== null && !isSelectionValid(newGraph, selection)) {
      options.onSelect(null);
    }
  }

  function addVertexAt(point: Point) {
    const graph = options.getGraph();
    const spot = freeSpot(graph, point);
    const newGraph = addVertex(graph, spot.x, spot.y);
    const newVertex = newGraph.vertices[newGraph.vertices.length - 1];
    apply(newGraph);
    options.onSelect({ kind: "vertex", id: newVertex.id });
  }

  function growFrom(sourceId: string, point: Point) {
    const graph = options.getGraph();
    const spot = freeSpot(graph, point);
    const withVertex = addVertex(graph, spot.x, spot.y);
    const newVertex = withVertex.vertices[withVertex.vertices.length - 1];
    apply(addEdge(withVertex, sourceId, newVertex.id));
    options.onSelect({ kind: "vertex", id: newVertex.id });
  }

  function connect(sourceId: string, targetId: string) {
    const graph = options.getGraph();
    const newGraph = addEdge(graph, sourceId, targetId);
    if (newGraph === graph) {
      return;
    }
    const newEdge = newGraph.edges[newGraph.edges.length - 1];
    apply(newGraph);
    options.onSelect({ kind: "edge", id: newEdge.id });
  }

  function addLoop(vertexId: string) {
    apply(addEdge(options.getGraph(), vertexId, vertexId));
  }

  function merge(vertexIds: string[]): boolean {
    const graph = options.getGraph();
    const newGraph = mergeVertices(graph, vertexIds, mergePoint(graph, vertexIds));
    if (newGraph === graph) {
      return false;
    }
    options.onChange(graph, newGraph);
    options.onSelect({ kind: "vertex", id: vertexIds[0] });
    return true;
  }

  function contractEdge(edgeId: string): boolean {
    const edge = findEdge(options.getGraph(), edgeId);
    return edge !== undefined && merge([edge.source, edge.target]);
  }

  function mergeSelected(): boolean {
    const selection = options.getSelection();
    return selection?.kind === "edge"
      ? contractEdge(selection.id)
      : merge(selectedIds(selection).vertexIds);
  }

  function makeArc(edgeId: string) {
    const graph = options.getGraph();
    const edge = findEdge(graph, edgeId);
    const source = edge && findVertex(graph, edge.source);
    const target = edge && findVertex(graph, edge.target);
    if (source && target) {
      apply(bendEdge(graph, edgeId, newArcBend(source, target)));
    }
  }

  function straighten(edgeId: string) {
    apply(bendEdge(options.getGraph(), edgeId, null));
  }

  function deleteVertex(vertexId: string) {
    apply(removeVertex(options.getGraph(), vertexId));
  }

  function deleteEdge(edgeId: string) {
    apply(removeEdge(options.getGraph(), edgeId));
  }

  function deleteSelected() {
    const selection = options.getSelection();
    if (selection === null) {
      return;
    }
    apply(removeSelected(options.getGraph(), selection));
    options.onSelect(null);
  }

  function arrange(kind: LayoutKind) {
    const selection = options.getSelection();
    let rootId: string | null = null;
    if (selection !== null && selection.kind === "vertex") {
      rootId = selection.id;
    }
    apply(layoutGraph(options.getGraph(), kind, rootId));
  }

  function paste(clipboard: GraphClipboard, shift: Point) {
    const result = pasteClipboard(options.getGraph(), clipboard, shift);
    apply(result.graph);
    options.onSelect(result.selection);
  }

  function moveSelected(dx: number, dy: number, record: boolean) {
    const vertexIds = selectedIds(options.getSelection()).vertexIds;
    if (vertexIds.length === 0) {
      return;
    }
    const graph = options.getGraph();
    if (wouldOverlap(graph, vertexIds, dx, dy) && !wouldOverlap(graph, vertexIds, 0, 0)) {
      return;
    }
    const newGraph = moveVertices(graph, vertexIds, dx, dy);
    if (record) {
      apply(newGraph);
    } else {
      options.onMove(newGraph);
    }
  }

  function rename(target: RenameTarget, label: string) {
    const graph = options.getGraph();
    if (target.kind === "vertex") {
      apply(updateVertex(graph, target.id, { label: label }));
    } else {
      apply(updateEdge(graph, target.id, { label: label }));
    }
  }

  function selectEverything() {
    options.onSelect(selectAll(options.getGraph()));
  }

  function paint(target: MenuTarget, color: GraphColor) {
    const graph = options.getGraph();
    if (target.kind === "vertex") {
      apply(updateVertex(graph, target.id, { color: color }));
    } else if (target.kind === "edge") {
      apply(updateEdge(graph, target.id, { color: color }));
    } else if (target.kind === "group") {
      apply(paintSelected(graph, options.getSelection(), color));
    }
  }

  return {
    apply: apply,
    addVertexAt: addVertexAt,
    connect: connect,
    growFrom: growFrom,
    addLoop: addLoop,
    makeArc: makeArc,
    straighten: straighten,
    contractEdge: contractEdge,
    mergeSelected: mergeSelected,
    deleteVertex: deleteVertex,
    deleteEdge: deleteEdge,
    deleteSelected: deleteSelected,
    paste: paste,
    moveSelected: moveSelected,
    rename: rename,
    arrange: arrange,
    selectEverything: selectEverything,
    paint: paint,
  };
}
