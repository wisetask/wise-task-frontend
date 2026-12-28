import { ref, watch, type Ref } from "vue";
import type { Graph } from "@/entities/graph";
import { graphEgg, textEgg, type Egg, type SketchId } from "./constructorEggs";
import type { TaskDraft } from "./taskDraft";

export function useEggs(draft: Ref<TaskDraft>, showToast: (text: string) => void) {
  const special = ref<SketchId | "">("");
  const specialKey = ref(0);
  const seen = new Set<string>();

  function tryEgg(egg: Egg | null) {
    if (egg === null || seen.has(egg.id)) {
      return;
    }
    seen.add(egg.id);
    showToast(egg.text);
    if (egg.sketch !== "") {
      special.value = egg.sketch;
      specialKey.value = specialKey.value + 1;
    }
  }

  function skipEggOf(graph: Graph) {
    const egg = graphEgg(graph);
    if (egg !== null) {
      seen.add(egg.id);
    }
  }

  watch(
    () => draft.value.name + "\n" + draft.value.description,
    () => {
      tryEgg(textEgg(draft.value.name, draft.value.description));
    },
  );

  watch(
    () => draft.value.graph,
    (graph) => {
      if (draft.value.hasGraph) {
        tryEgg(graphEgg(graph));
      }
    },
  );

  return { special, specialKey, skipEggOf };
}
