import { fromBackendGraph, type BackendGraph, type Graph } from "@/entities/graph";
import { apolloClient } from "@/shared/api";
import { GetTaskGraphQuery } from "../api/getTaskGraph";

const loaded = new Map<string, Promise<Graph | null>>();

export function graphOrNull(data: BackendGraph | null): Graph | null {
  if (data === null) {
    return null;
  }
  const graph = fromBackendGraph(data).graph;
  if (graph.vertices.length === 0) {
    return null;
  }
  return graph;
}

async function fetchTaskGraph(taskId: string): Promise<Graph | null> {
  try {
    const { data } = await apolloClient.query({
      query: GetTaskGraphQuery,
      variables: { id: taskId },
    });
    const task = data.getTask;
    if (task.__typename !== "TaskGraph") {
      return null;
    }
    return graphOrNull(task.graph ?? null);
  } catch {
    return null;
  }
}

export function rememberThumbGraph(taskId: string, data: BackendGraph | null | undefined) {
  if (data === undefined) {
    loaded.set(taskId, Promise.resolve(null));
    return;
  }
  loaded.set(taskId, Promise.resolve(graphOrNull(data)));
}

export function loadThumbGraph(taskId: string): Promise<Graph | null> {
  const known = loaded.get(taskId);
  if (known !== undefined) {
    return known;
  }
  const promise = fetchTaskGraph(taskId);
  loaded.set(taskId, promise);
  return promise;
}
