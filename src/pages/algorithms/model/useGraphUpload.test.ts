// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addVertex,
  createEmptyGraph,
  graphToFileText,
  saveGraph,
  type Graph,
} from "@/entities/graph";
import { useGraphUpload } from "./useGraphUpload";

const GRAPH = addVertex(createEmptyGraph(false), 0, 0);

describe("useGraphUpload", () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
    });
  });

  it("opens a graph from a file and explains a broken one", async () => {
    const onLoad = vi.fn<(graph: Graph) => void>();
    const { fromFile, message, isError } = useGraphUpload(onLoad);
    await fromFile(new File(["не граф"], "a.json"));
    expect(isError.value).toBe(true);
    expect(onLoad).not.toHaveBeenCalled();
    await fromFile(new File([graphToFileText(GRAPH)], "b.json"));
    expect(message.value).toContain("b.json");
    expect(isError.value).toBe(false);
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it("takes the graph drawn in the sandbox", () => {
    const onLoad = vi.fn<(graph: Graph) => void>();
    const { fromSandbox, isError } = useGraphUpload(onLoad);
    fromSandbox();
    expect(isError.value).toBe(true);
    saveGraph(window.localStorage, GRAPH);
    fromSandbox();
    expect(onLoad).toHaveBeenCalledWith(GRAPH);
    expect(isError.value).toBe(false);
  });
});
