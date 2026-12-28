import { ref, watch, type Ref } from "vue";
import { setDirected } from "@/entities/graph";
import { studentStartGraph, type ConstructorTab, type TaskDraft } from "./taskDraft";

function taskSnapshot(draft: TaskDraft): string {
  return JSON.stringify([draft.hasGraph ? draft.graph : null, draft.rules]);
}

export function useTrial(draft: Ref<TaskDraft>, activeTab: Ref<ConstructorTab>) {
  const trialGraph = ref(studentStartGraph(draft.value));
  const trialKey = ref(0);
  let startedFrom = taskSnapshot(draft.value);

  function restart() {
    startedFrom = taskSnapshot(draft.value);
    trialGraph.value = studentStartGraph(draft.value);
    trialKey.value = trialKey.value + 1;
  }

  function setTrialDirected(isDirected: boolean) {
    trialGraph.value = setDirected(trialGraph.value, isDirected);
  }

  watch(activeTab, (tab) => {
    if (tab === "student" && startedFrom !== taskSnapshot(draft.value)) {
      restart();
    }
  });

  return { trialGraph, trialKey, restart, setTrialDirected };
}
