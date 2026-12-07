import { toGraphInput, type Graph, type GraphInput } from "@/entities/graph";
import { createId } from "@/shared/lib/createId";
import type { TaskView } from "@/widgets/task-view";

export function comparesWithTaskGraph(view: TaskView): boolean {
  for (const check of view.checks) {
    if (check.pluginType === "GRAPH_NEW_GRAPH") {
      return true;
    }
  }
  return false;
}

export function solutionGraphs(view: TaskView, answer: Graph): GraphInput[] {
  const graphs: GraphInput[] = [];
  if (view.graph !== null && comparesWithTaskGraph(view)) {
    graphs.push(toGraphInput(view.graph, createId()));
  }
  graphs.push(toGraphInput(answer, createId()));
  return graphs;
}
