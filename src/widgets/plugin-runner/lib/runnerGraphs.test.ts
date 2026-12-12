import { describe, expect, it } from "vitest";
import { addVertex, createEmptyGraph } from "@/entities/graph";
import {
  graphTitles,
  hasEmptyGraph,
  runnerRules,
  startGraphs,
  turnGraphs,
  withLoadedGraph,
} from "./runnerGraphs";

describe("runner graphs", () => {
  it("asks for two graphs only for a new graph plugin", () => {
    expect(graphTitles("GRAPH_PROPERTY")).toEqual(["Граф"]);
    expect(graphTitles("GRAPH_NEW_GRAPH")).toEqual(["Исходный граф", "Новый граф"]);
    expect(startGraphs("GRAPH_NEW_GRAPH", "ANY").length).toBe(2);
  });

  it("follows the plugin graph type", () => {
    expect(startGraphs("GRAPH_PROPERTY", "DIRECT")[0].isDirected).toBe(true);
    expect(startGraphs("GRAPH_PROPERTY", "UNDIRECT")[0].isDirected).toBe(false);
    expect(runnerRules("DIRECT").direction).toBe("directed");
    expect(runnerRules("UNDIRECT").direction).toBe("undirected");
    expect(runnerRules("ANY").direction).toBe("any");
  });

  it("turns every graph to the chosen direction and keeps the vertices", () => {
    const graphs = startGraphs("GRAPH_NEW_GRAPH", "ANY");
    graphs[0] = addVertex(graphs[0], 0, 0);
    const turned = turnGraphs(graphs, true);
    expect(turned[0].isDirected).toBe(true);
    expect(turned[1].isDirected).toBe(true);
    expect(turned[0].vertices.length).toBe(1);
  });

  it("puts a graph from a file on its canvas and keeps both graphs of one direction", () => {
    const graphs = startGraphs("GRAPH_NEW_GRAPH", "ANY");
    const loaded = addVertex(createEmptyGraph(true), 0, 0);
    const result = withLoadedGraph(graphs, 1, loaded, "ANY");
    expect(result[1].vertices.length).toBe(1);
    expect(result[0].isDirected).toBe(true);
    expect(result[1].isDirected).toBe(true);
  });

  it("turns a graph from a file to the direction the plugin needs", () => {
    const loaded = addVertex(createEmptyGraph(true), 0, 0);
    const result = withLoadedGraph(
      startGraphs("GRAPH_PROPERTY", "UNDIRECT"),
      0,
      loaded,
      "UNDIRECT",
    );
    expect(result[0].isDirected).toBe(false);
    expect(result[0].vertices.length).toBe(1);
  });

  it("finds an empty graph", () => {
    const graphs = startGraphs("GRAPH_NEW_GRAPH", "ANY");
    expect(hasEmptyGraph(graphs)).toBe(true);
    graphs[0] = addVertex(graphs[0], 0, 0);
    expect(hasEmptyGraph(graphs)).toBe(true);
    graphs[1] = addVertex(graphs[1], 0, 0);
    expect(hasEmptyGraph(graphs)).toBe(false);
  });
});
