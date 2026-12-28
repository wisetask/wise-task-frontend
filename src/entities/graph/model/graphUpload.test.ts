import { describe, expect, it } from "vitest";
import { graphToFileText } from "./graphFile";
import { MAX_GRAPH_FILE_SIZE, readGraphFile } from "./graphUpload";
import { addVertex, createEmptyGraph } from "./operations";

describe("readGraphFile", () => {
  it("opens a graph saved by the editor", async () => {
    const graph = addVertex(createEmptyGraph(true), 10, 20);
    const result = await readGraphFile(new File([graphToFileText(graph)], "graph.json"));
    expect(result).toMatchObject({ ok: true, graph: { isDirected: true } });
  });

  it("explains what is wrong with a file", async () => {
    expect(await readGraphFile(new File([], "a.json"))).toMatchObject({
      error: "Выбранный файл пустой.",
    });
    const large = new File(["x".repeat(MAX_GRAPH_FILE_SIZE + 1)], "b.json");
    expect(await readGraphFile(large)).toMatchObject({ ok: false });
    expect(await readGraphFile(new File(["текст"], "c.json"))).toMatchObject({ ok: false });
  });
});
