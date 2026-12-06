import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  evaluateCombFormula,
  solveTaskInWorker,
  useCombTaskStorage,
} from "@/entities/combinatorics";
import type { AttemptItem } from "../ui/CombTaskAttempts.vue";
import { describeSetNode } from "./combTaskList";
import { markCombTaskSolved, markCombTaskTried, pushRecentCombTask } from "./useCombTaskCatalog";

export function useCombTaskSolve() {
  const route = useRoute();
  const storage = useCombTaskStorage();

  const answerInput = ref("");
  const attempts = ref<AttemptItem[]>([]);
  const isChecking = ref(false);
  let attemptSeq = 0;

  const taskId = computed(() => String(route.params.id ?? ""));
  const task = computed(() => (taskId.value ? storage.getById(taskId.value) : undefined));

  const sourceSetSummary = computed(() =>
    task.value ? describeSetNode(task.value.sourceSet) : "",
  );

  watch(
    task,
    (current) => {
      if (current) {
        pushRecentCombTask({ id: current.id, name: current.metadata.name });
      }
    },
    { immediate: true },
  );

  watch(taskId, () => {
    answerInput.value = "";
    attempts.value = [];
    isChecking.value = false;
  });

  async function submitFormula(rawFormula: string) {
    const currentTask = task.value;
    if (!currentTask || isChecking.value) return;

    const targetId = currentTask.id;
    let userValue: number;

    try {
      userValue = evaluateCombFormula(rawFormula);
    } catch {
      return;
    }

    isChecking.value = true;
    try {
      const expected = await solveTaskInWorker(currentTask);
      if (task.value?.id !== targetId) return;

      const isCorrect = userValue === expected.valid;
      const time = new Date().toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      });

      attempts.value = [
        {
          id: ++attemptSeq,
          time,
          formula: rawFormula,
          computedValue: userValue,
          isCorrect,
          totalSpace: expected.total,
          durationMs: expected.durationMs,
        },
        ...attempts.value,
      ];

      if (isCorrect) {
        markCombTaskSolved(targetId);
      } else {
        markCombTaskTried(targetId);
      }
    } finally {
      if (task.value?.id === targetId) {
        isChecking.value = false;
      }
    }
  }

  onMounted(() => {
    storage.whenReady();
  });

  return {
    isReady: storage.isReady,
    task,
    sourceSetSummary,
    answerInput,
    attempts,
    isChecking,
    submitFormula,
  };
}
