import { ref } from "vue";
import { browserStorage, loadGraph, readGraphFile, type Graph } from "@/entities/graph";

export function useGraphUpload(onLoad: (graph: Graph) => void) {
  const message = ref("");
  const isError = ref(false);

  function tell(text: string, failed: boolean) {
    message.value = text;
    isError.value = failed;
  }

  function accept(graph: Graph, text: string) {
    if (graph.vertices.length === 0) {
      tell("В этом графе нет вершин.", true);
      return;
    }
    onLoad(graph);
    tell(text, false);
  }

  async function fromFile(file: File) {
    const result = await readGraphFile(file);
    if (!result.ok) {
      tell(result.error, true);
      return;
    }
    const skipped =
      result.skippedEdges > 0 ? ` Пропущено повторных рёбер: ${result.skippedEdges}.` : "";
    accept(result.graph, `Открыт граф из файла ${file.name}.${skipped}`);
  }

  function fromSandbox() {
    const saved = loadGraph(browserStorage());
    if (saved === null || saved.vertices.length === 0) {
      tell("В песочнице пока пусто. Нарисуйте там граф, и он появится здесь.", true);
      return;
    }
    accept(saved, "Открыт граф из песочницы. Сама песочница не изменится.");
  }

  function fromLibrary(graph: Graph, name: string) {
    accept(graph, name === "" ? "Открыт граф из библиотеки." : `Открыт граф «${name}».`);
  }

  function hideMessage() {
    message.value = "";
  }

  return { message, isError, fromFile, fromSandbox, fromLibrary, hideMessage };
}
