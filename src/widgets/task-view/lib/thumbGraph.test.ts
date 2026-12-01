import { describe, expect, it, vi } from "vitest";
import type { BackendGraph } from "@/entities/graph";
import { loadThumbGraph, rememberThumbGraph } from "./thumbGraph";

const query = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", () => ({
  apolloClient: { query: query },
  graphql: (source: string) => source,
}));

function fullGraph(): BackendGraph {
  return {
    id: "g1",
    isDirect: false,
    vertexList: [
      { id: 1, label: "A", weight: 0, xCoordinate: 0, yCoordinate: 0, color: "GRAY" },
      { id: 2, label: "B", weight: 0, xCoordinate: 100, yCoordinate: 0, color: "GRAY" },
    ],
    edgeList: [{ source: 1, target: 2, weight: 0, label: "", color: "GRAY" }],
  };
}

describe("rememberThumbGraph", () => {
  it("uses the graph from the list without asking the server", async () => {
    rememberThumbGraph("task-full", fullGraph());
    const graph = await loadThumbGraph("task-full");
    expect(graph?.vertices.length).toBe(2);
    expect(query).not.toHaveBeenCalled();
  });

  it("falls back to the server when the list gave only the id", async () => {
    query.mockRejectedValueOnce(new Error("offline"));
    rememberThumbGraph("task-empty", { id: "g2", isDirect: false, vertexList: [], edgeList: [] });
    const graph = await loadThumbGraph("task-empty");
    expect(graph).toBeNull();
    expect(query).toHaveBeenCalledTimes(1);
  });
});
