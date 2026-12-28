import { graphFromFileText, type GraphFileResult } from "./graphFile";

const MEGABYTE = 1024 * 1024;
export const MAX_GRAPH_FILE_SIZE = MEGABYTE;

export async function readGraphFile(file: File): Promise<GraphFileResult> {
  if (file.size === 0) {
    return { ok: false, error: "Выбранный файл пустой." };
  }
  if (file.size > MAX_GRAPH_FILE_SIZE) {
    return {
      ok: false,
      error: `Файл слишком большой. Максимальный размер ${MAX_GRAPH_FILE_SIZE / MEGABYTE} МБ.`,
    };
  }
  return graphFromFileText(await file.text());
}
