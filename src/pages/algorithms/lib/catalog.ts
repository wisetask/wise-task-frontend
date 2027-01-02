import { compareNames, type Graph } from "@/entities/graph";
import { CONNECTIVITY } from "./catalog/connectivity";
import { COLORING_AND_FLOWS } from "./catalog/flows";
import { PATHS } from "./catalog/paths";
import { ROUTES } from "./catalog/routes";
import { TRAVERSALS } from "./catalog/traversals";
import { TREES } from "./catalog/trees";
import type { AlgorithmInfo } from "./catalog/types";

export type { AlgorithmInfo } from "./catalog/types";

export interface AlgorithmGroup {
  title: string;
  items: AlgorithmInfo[];
}

export const ALGORITHMS: AlgorithmInfo[] = [
  ...TRAVERSALS,
  ...CONNECTIVITY,
  ...PATHS,
  ...TREES,
  ...ROUTES,
  ...COLORING_AND_FLOWS,
];

export function findAlgorithm(id: string): AlgorithmInfo {
  return ALGORITHMS.find((info) => info.id === id) ?? ALGORITHMS[0];
}

export function searchAlgorithms(query: string): AlgorithmGroup[] {
  const text = query.trim().toLowerCase();
  const byTitle = ALGORITHMS.filter((info) => info.title.toLowerCase().includes(text));
  const found =
    byTitle.length > 0
      ? byTitle
      : ALGORITHMS.filter((info) => info.group.toLowerCase().includes(text));
  const groups: AlgorithmGroup[] = [];
  for (const info of found) {
    const group = groups.find((item) => item.title === info.group);
    if (group === undefined) {
      groups.push({ title: info.group, items: [info] });
    } else {
      group.items.push(info);
    }
  }
  return groups;
}

function vertexIdsByName(graph: Graph): string[] {
  return graph.vertices
    .slice()
    .sort((first, second) => compareNames(first.label, second.label))
    .map((vertex) => vertex.id);
}

export function firstVertexId(graph: Graph): string {
  return vertexIdsByName(graph)[0] ?? "";
}

export function lastVertexId(graph: Graph): string {
  return vertexIdsByName(graph).pop() ?? "";
}
