import { describe, expect, it } from "vitest";
import { addVertex, createEmptyGraph } from "@/entities/graph";
import { allowEverything } from "@/widgets/graph-editor";
import type { TaskView } from "@/widgets/task-view";
import { comparesWithTaskGraph, solutionGraphs } from "./solutionGraphs";

function taskView(pluginType: string): TaskView {
  return {
    id: "t1",
    name: "Дополнение",
    category: "Операции",
    description: "Постройте дополнение графа",
    author: "",
    isHiddenMistake: false,
    graph: addVertex(createEmptyGraph(false), 0, 0),
    skippedEdges: 0,
    rules: allowEverything(),
    checks: [{ pluginId: "p1", pluginType: pluginType, text: "Проверка", mistakeText: "" }],
  };
}

describe("solution graphs", () => {
  it("sends only the answer for ordinary checks", () => {
    const view = taskView("GRAPH_PROPERTY");
    const answer = addVertex(addVertex(createEmptyGraph(false), 0, 0), 10, 0);
    const graphs = solutionGraphs(view, answer);
    expect(comparesWithTaskGraph(view)).toBe(false);
    expect(graphs.length).toBe(1);
    expect(graphs[0].vertexCount).toBe(2);
  });

  it("sends the task graph first and then the answer for a new graph check", () => {
    const view = taskView("GRAPH_NEW_GRAPH");
    const answer = addVertex(addVertex(createEmptyGraph(false), 0, 0), 10, 0);
    const graphs = solutionGraphs(view, answer);
    expect(comparesWithTaskGraph(view)).toBe(true);
    expect(graphs.length).toBe(2);
    expect(graphs[0].vertexCount).toBe(1);
    expect(graphs[1].vertexCount).toBe(2);
  });

  it("sends only the answer when the task has no graph", () => {
    const view = taskView("GRAPH_NEW_GRAPH");
    view.graph = null;
    const graphs = solutionGraphs(view, createEmptyGraph(false));
    expect(graphs.length).toBe(1);
  });
});
