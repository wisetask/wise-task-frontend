import { nextTick, watch, type Ref } from "vue";
import type { Graph } from "@/entities/graph";
import { graphForRules, type TaskDraft } from "./taskDraft";

export interface OpenGraphEditor {
  replaceGraph: (graph: Graph) => void;
  fitView: () => void;
}

export function useDraftGraph(draft: Ref<TaskDraft>, editor: Ref<OpenGraphEditor | null>) {
  function put(graph: Graph) {
    if (editor.value !== null) {
      editor.value.replaceGraph(graph);
    } else {
      draft.value.graph = graph;
    }
  }

  function replaceGraph(graph: Graph) {
    put(graph);
    nextTick(() => {
      editor.value?.fitView();
    });
  }

  watch(
    () => draft.value.rules.direction,
    () => {
      const fixed = graphForRules(draft.value.graph, draft.value.rules);
      if (fixed !== draft.value.graph) {
        put(fixed);
      }
    },
  );

  return { replaceGraph };
}
