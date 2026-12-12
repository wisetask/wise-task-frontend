import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  parseCombUserAnswer,
  solveTaskInWorker,
  useCombTaskStorage,
  type AstSolveResult,
  type Rational,
  type TaskAst,
} from "@/entities/combinatorics";
import type { AttemptItem } from "../ui/CombTaskAttempts.vue";
import { describeSetNode } from "./combTaskList";
import { markCombTaskSolved, markCombTaskTried, pushRecentCombTask } from "./useCombTaskCatalog";

export function verifyCombSubmission(
  task: TaskAst,
  userItems: Rational[],
  expected: AstSolveResult,
): boolean {
  const mode = task.verifierOptions?.mode ?? "count";

  if (mode === "list") {
    const expectedList = expected.listValues ?? [];
    if (userItems.length !== expectedList.length) return false;
    if (userItems.some((r) => r.denominator !== 1n)) return false;

    const userNums = userItems.map((r) => Number(r.numerator)).sort((a, b) => a - b);
    const sysNums = [...expectedList].sort((a, b) => a - b);
    return userNums.every((val, idx) => val === sysNums[idx]);
  }

  if (userItems.length !== 1) return false;
  const userVal = userItems[0];

  if (mode === "index") {
    if (expected.foundIndex === undefined) return false;
    return userVal.denominator === 1n && Number(userVal.numerator) === expected.foundIndex;
  }

  // mode === "count" или "answer" (учитывает точную дробь fraction при normalize)
  if (expected.fraction) {
    return (
      userVal.numerator.toString() === expected.fraction.numerator &&
      userVal.denominator.toString() === expected.fraction.denominator
    );
  }

  return userVal.denominator === 1n && Number(userVal.numerator) === expected.valid;
}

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
    let userItems: Rational[];

    try {
      userItems = parseCombUserAnswer(rawFormula);
    } catch {
      return;
    }

    isChecking.value = true;
    try {
      const expected = await solveTaskInWorker(currentTask);
      if (task.value?.id !== targetId) return;

      const isCorrect = verifyCombSubmission(currentTask, userItems, expected);
      const formattedVal =
        userItems.length === 0 ? "∅" : userItems.map((r) => r.toFraction().formatted).join("; ");

      const time = new Date().toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      });

      attempts.value = [
        {
          id: ++attemptSeq,
          time,
          formula: rawFormula,
          computedValue: formattedVal,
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
