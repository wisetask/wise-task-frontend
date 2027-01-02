import type { Graph, Trace } from "@/entities/graph";

export interface Legend {
  current: string;
  frontier: string;
  visited: string;
  tree: string;
  labels: string;
}

export interface AlgorithmInfo {
  id: string;
  title: string;
  group: string;
  about: string;
  cost: string;
  resultTitle: string;
  needsStart: boolean;
  needsFinish?: boolean;
  onlyDirected?: boolean;
  lines: string[];
  legend: Legend;
  example: () => Graph;
  run: (graph: Graph, startId: string, finishId: string) => Trace;
}
