import {
  nameOf,
  runBfs,
  runDfs,
  runDijkstra,
  runPrim,
  type Graph,
  type Trace,
} from "@/entities/graph";

export type AlgorithmKind = "bfs" | "dfs" | "dijkstra" | "prim";

export interface AlgorithmStep {
  current: string | null;
  visited: string[];
  frontier: string[];
  treeEdges: string[];
  activeEdge: string | null;
  labels: Record<string, string>;
  structureTitle: string;
  structure: string[];
  note: string;
}

export interface AlgorithmRun {
  kind: AlgorithmKind;
  title: string;
  steps: AlgorithmStep[];
  error: string;
}

export const ALGORITHM_KINDS: AlgorithmKind[] = ["bfs", "dfs", "dijkstra", "prim"];

export const ALGORITHM_TITLES: Record<AlgorithmKind, string> = {
  bfs: "Обход в ширину",
  dfs: "Обход в глубину",
  dijkstra: "Дейкстра",
  prim: "Остов (Прим)",
};

function traceOf(kind: AlgorithmKind, graph: Graph, startId: string): Trace {
  if (kind === "bfs") {
    return runBfs(graph, startId);
  }
  if (kind === "dfs") {
    return runDfs(graph, startId);
  }
  if (kind === "dijkstra") {
    return runDijkstra(graph, startId);
  }
  if (graph.isDirected) {
    return { steps: [], error: "Остов Прима строят только для неориентированного графа." };
  }
  return runPrim(graph, startId);
}

export function runAlgorithm(kind: AlgorithmKind, graph: Graph, startId: string): AlgorithmRun {
  const trace = traceOf(kind, graph, startId);
  return {
    kind: kind,
    title: ALGORITHM_TITLES[kind] + " из " + nameOf(graph, startId),
    steps: trace.steps,
    error: trace.error,
  };
}
