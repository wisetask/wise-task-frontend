import { describe, expect, it, vi } from "vitest";
import { addVertex, createEmptyGraph } from "@/entities/graph";
import { useRunPlugin } from "./useRunPlugin";

const mutate = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api")>();
  return { ...actual, apolloClient: { mutate: mutate } };
});

describe("useRunPlugin", () => {
  it("sends the graphs and shows the answer", async () => {
    mutate.mockReset();
    mutate.mockResolvedValueOnce({ data: { executePluginOnGraphs: ["true"] } });
    const runner = useRunPlugin();
    await runner.run("p1", "GRAPH_PROPERTY", [addVertex(createEmptyGraph(false), 0, 0)]);
    const request = mutate.mock.calls[0][0].variables.request;
    expect(request.pluginId).toBe("p1");
    expect(request.graphs.length).toBe(1);
    expect(request.graphs[0].vertexCount).toBe(1);
    expect(runner.answer.value).toEqual({ text: "Свойство выполняется.", tone: "yes" });
    expect(runner.running.value).toBe(false);
  });

  it("keeps the error text when the run fails", async () => {
    mutate.mockReset();
    mutate.mockRejectedValueOnce(new Error("boom"));
    const runner = useRunPlugin();
    await runner.run("p1", "GRAPH_PROPERTY", [createEmptyGraph(false)]);
    expect(runner.answer.value).toBeNull();
    expect(runner.errorText.value).toBe("Не получилось запустить плагин. Попробуйте ещё раз.");
    runner.reset();
    expect(runner.errorText.value).toBe("");
  });
});
