import { describe, expect, it } from "vitest";
import { loadedText, MAX_GRAPH_FILE_SIZE, readGraphFile } from "./runnerFile";

function textFile(text: string): File {
  return new File([text], "graph.json", { type: "application/json" });
}

describe("runner file", () => {
  it("reads a graph saved by the editor", async () => {
    const text = JSON.stringify({
      isDirect: false,
      vertexList: [
        { id: 1, label: "A", weight: 0, xCoordinate: 0, yCoordinate: 0, color: "GRAY" },
        { id: 2, label: "B", weight: 0, xCoordinate: 100, yCoordinate: 0, color: "GRAY" },
      ],
      edgeList: [{ source: 1, target: 2, weight: 0, label: "", color: "GRAY" }],
    });
    const result = await readGraphFile(textFile(text));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.graph.vertices.length).toBe(2);
      expect(result.graph.edges.length).toBe(1);
    }
  });

  it("refuses an empty, a huge or a broken file", async () => {
    expect((await readGraphFile(textFile(""))).ok).toBe(false);
    expect((await readGraphFile(textFile("x".repeat(MAX_GRAPH_FILE_SIZE + 1)))).ok).toBe(false);
    expect((await readGraphFile(textFile("не json"))).ok).toBe(false);
  });

  it("says how the file was opened", () => {
    expect(loadedText("k5.json", 0)).toBe("Открыт граф из файла k5.json. Ctrl+Z вернёт прежний.");
    expect(loadedText("k5.json", 2)).toContain("пропущено рёбер: 2");
  });
});
