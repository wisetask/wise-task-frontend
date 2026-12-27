import type { Edge, Graph } from "./types";

function edgeKey(edge: Edge, isDirected: boolean): string {
  const ends = [edge.source, edge.target];
  return (isDirected ? ends : ends.sort()).join(">");
}

export function mergeVertices(
  graph: Graph,
  vertexIds: string[],
  place: { x: number; y: number },
): Graph {
  const merged = new Set(
    vertexIds.filter((id) => graph.vertices.some((vertex) => vertex.id === id)),
  );
  if (merged.size < 2) {
    return graph;
  }
  const [keptId] = merged;

  const vertices = graph.vertices
    .filter((vertex) => vertex.id === keptId || !merged.has(vertex.id))
    .map((vertex) => (vertex.id === keptId ? { ...vertex, x: place.x, y: place.y } : vertex));

  const seen = new Set<string>();
  const edges = graph.edges
    .filter(
      ({ source, target }) => source === target || !(merged.has(source) && merged.has(target)),
    )
    .map((edge) => ({
      ...edge,
      source: merged.has(edge.source) ? keptId : edge.source,
      target: merged.has(edge.target) ? keptId : edge.target,
    }))
    .filter((edge) => {
      const key = edgeKey(edge, graph.isDirected);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });

  return { ...graph, vertices, edges };
}
