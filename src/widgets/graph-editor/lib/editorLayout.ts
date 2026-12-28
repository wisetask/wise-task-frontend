import { PHONE_UP_TO, TWO_COLUMNS_FROM } from "@/shared/config/breakpoints";
import { findVertex, type Graph } from "@/entities/graph";
import { selectedIds, type GraphSelection } from "./selection";

export type PanelPlace = "side" | "drawer" | "sheet";

const COLUMN_TOOLS_HEIGHT = 400;

export function panelPlace(width: number): PanelPlace {
  if (width === 0 || width >= TWO_COLUMNS_FROM) {
    return "side";
  }
  return width >= PHONE_UP_TO ? "drawer" : "sheet";
}

export function toolsInRow(width: number, height: number): boolean {
  if (width === 0) {
    return false;
  }
  return width < PHONE_UP_TO || height < COLUMN_TOOLS_HEIGHT;
}

export function panelButtonText(graph: Graph, selection: GraphSelection | null): string {
  if (selection === null) {
    return "Свойства";
  }
  if (selection.kind === "vertex") {
    return "Вершина " + (findVertex(graph, selection.id)?.label ?? "");
  }
  if (selection.kind === "edge") {
    return "Ребро";
  }
  const { vertexIds, edgeIds } = selectedIds(selection);
  return "Выбрано: " + (vertexIds.length + edgeIds.length);
}
