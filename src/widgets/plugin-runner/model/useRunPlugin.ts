import { ref } from "vue";
import { toGraphInput, type Graph, type GraphInput } from "@/entities/graph";
import type { PluginType } from "@/features/task-conditions";
import { apolloClient } from "@/shared/api";
import { createId } from "@/shared/lib/createId";
import { ExecutePluginOnGraphsMutation } from "../api/executePlugin";
import { pluginAnswer, type PluginAnswer } from "../lib/pluginAnswer";
import { runErrorText } from "../lib/runError";

export function useRunPlugin() {
  const answer = ref<PluginAnswer | null>(null);
  const errorText = ref("");
  const running = ref(false);

  async function run(pluginId: string, pluginType: PluginType, graphs: Graph[]) {
    running.value = true;
    answer.value = null;
    errorText.value = "";
    const inputs: GraphInput[] = [];
    for (const graph of graphs) {
      inputs.push(toGraphInput(graph, createId()));
    }
    try {
      const result = await apolloClient.mutate({
        mutation: ExecutePluginOnGraphsMutation,
        variables: { request: { pluginId: pluginId, graphs: inputs } },
      });
      const answers = result.data ? result.data.executePluginOnGraphs : [];
      answer.value = pluginAnswer(pluginType, answers);
    } catch (caught) {
      errorText.value = runErrorText(caught);
    } finally {
      running.value = false;
    }
  }

  function reset() {
    answer.value = null;
    errorText.value = "";
  }

  return { answer, errorText, running, run, reset };
}
