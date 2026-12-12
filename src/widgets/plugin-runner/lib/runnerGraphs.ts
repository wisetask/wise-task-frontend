import { createEmptyGraph, setDirected, type Graph } from "@/entities/graph";
import type { GraphType, PluginType } from "@/features/task-conditions";
import { allowEverything, withDirection, type EditorRules } from "@/widgets/graph-editor";

export function graphTitles(pluginType: PluginType): string[] {
  if (pluginType === "GRAPH_NEW_GRAPH") {
    return ["Исходный граф", "Новый граф"];
  }
  return ["Граф"];
}

export function startGraphs(pluginType: PluginType, graphType: GraphType): Graph[] {
  const graphs: Graph[] = [];
  for (let index = 0; index < graphTitles(pluginType).length; index += 1) {
    graphs.push(createEmptyGraph(graphType === "DIRECT"));
  }
  return graphs;
}

export function runnerRules(graphType: GraphType): EditorRules {
  if (graphType === "DIRECT") {
    return withDirection(allowEverything(), "directed");
  }
  if (graphType === "UNDIRECT") {
    return withDirection(allowEverything(), "undirected");
  }
  return allowEverything();
}

export function turnGraphs(graphs: Graph[], isDirected: boolean): Graph[] {
  const result: Graph[] = [];
  for (const graph of graphs) {
    result.push(setDirected(graph, isDirected));
  }
  return result;
}

export function withLoadedGraph(
  graphs: Graph[],
  index: number,
  loaded: Graph,
  graphType: GraphType,
): Graph[] {
  let isDirected = loaded.isDirected;
  if (graphType === "DIRECT") {
    isDirected = true;
  }
  if (graphType === "UNDIRECT") {
    isDirected = false;
  }
  const result: Graph[] = [];
  for (let i = 0; i < graphs.length; i += 1) {
    if (i === index) {
      result.push(setDirected(loaded, isDirected));
    } else {
      result.push(setDirected(graphs[i], isDirected));
    }
  }
  return result;
}

export function hasEmptyGraph(graphs: Graph[]): boolean {
  for (const graph of graphs) {
    if (graph.vertices.length === 0) {
      return true;
    }
  }
  return false;
}
