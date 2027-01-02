import { graphFromFileText, type GraphFileResult } from "@/entities/graph";

export const MAX_GRAPH_FILE_SIZE = 1024 * 1024;

export async function readGraphFile(file: File): Promise<GraphFileResult> {
  if (file.size === 0) {
    return { ok: false, error: "Файл пустой." };
  }
  if (file.size > MAX_GRAPH_FILE_SIZE) {
    return { ok: false, error: "Файл слишком большой. Максимальный размер 1 МБ." };
  }
  return graphFromFileText(await file.text());
}

export function loadedText(fileName: string, skippedEdges: number): string {
  if (skippedEdges > 0) {
    return (
      "Граф из файла " +
      fileName +
      " открыт, но пропущено рёбер: " +
      skippedEdges +
      ". Это повторы или рёбра к несуществующим вершинам."
    );
  }
  return "Открыт граф из файла " + fileName + ". Ctrl+Z вернёт прежний.";
}
