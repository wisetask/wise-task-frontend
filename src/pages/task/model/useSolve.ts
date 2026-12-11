import { ref, shallowRef } from "vue";
import type { Graph } from "@/entities/graph";
import { apolloClient } from "@/shared/api";
import { toCheckResult, type CheckResult, type TaskView } from "@/widgets/task-view";
import { SolveTaskGraphMutation } from "../api/solveTask";
import { logSolveError } from "./errors";
import { solutionGraphs } from "./solutionGraphs";

export function useSolve() {
  const checking = ref(false);
  const result = shallowRef<CheckResult | null>(null);
  const error = shallowRef<unknown>(null);

  async function check(view: TaskView, answer: Graph) {
    checking.value = true;
    result.value = null;
    error.value = null;
    try {
      const { data } = await apolloClient.mutate({
        mutation: SolveTaskGraphMutation,
        variables: {
          solution: {
            taskId: view.id,
            graphs: solutionGraphs(view, answer),
          },
        },
      });
      const solution = data?.solveTaskGraph;
      if (!solution) {
        const emptyResponse = new Error("Пустой ответ сервера");
        emptyResponse.name = "EmptySolveResponseError";
        throw emptyResponse;
      }
      result.value = toCheckResult(solution.isCorrect, solution.pluginResults ?? [], view);
    } catch (caught) {
      error.value = caught;
    } finally {
      checking.value = false;
      if (error.value !== null) {
        logSolveError(view.id, error.value);
      }
    }
  }

  function clear() {
    result.value = null;
    error.value = null;
  }

  return { checking, result, error, check, clear };
}
