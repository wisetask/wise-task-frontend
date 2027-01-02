import { describe, expect, it } from "vitest";
import { addVertex, createEmptyGraph } from "@/entities/graph";
import { panelButtonText, panelPlace, toolsInRow } from "./editorLayout";

describe("editor layout", () => {
  it("puts the properties panel where it fits", () => {
    expect(panelPlace(0)).toBe("side");
    expect(panelPlace(1200)).toBe("side");
    expect(panelPlace(670)).toBe("drawer");
    expect(panelPlace(390)).toBe("sheet");
  });

  it("turns the toolbar into a row on narrow and on low screens", () => {
    expect(toolsInRow(0, 0)).toBe(false);
    expect(toolsInRow(900, 700)).toBe(false);
    expect(toolsInRow(390, 700)).toBe(true);
    expect(toolsInRow(840, 320)).toBe(true);
  });

  it("names the selected object on the panel button", () => {
    const graph = addVertex(createEmptyGraph(false), 0, 0);
    const [vertex] = graph.vertices;

    expect(panelButtonText(graph, null)).toBe("Свойства");
    expect(panelButtonText(graph, { kind: "vertex", id: vertex.id })).toBe("Вершина 1");
    expect(panelButtonText(graph, { kind: "edge", id: "e" })).toBe("Ребро");
    expect(panelButtonText(graph, { kind: "group", vertexIds: ["a", "b"], edgeIds: ["c"] })).toBe(
      "Выбрано: 3",
    );
  });
});
