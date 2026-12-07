import { ref, shallowRef } from "vue";
import { fromBackendGraph, type Graph } from "@/entities/graph";
import { apolloClient } from "@/shared/api";
import { toCheckResult, toTaskView, type CheckResult, type TaskView } from "@/widgets/task-view";
import { GetSolutionQuery } from "../api/getSolution";

export function useSolution() {
  const view = shallowRef<TaskView | null>(null);
  const answer = shallowRef<Graph | null>(null);
  const result = shallowRef<CheckResult | null>(null);
  const isUnsupported = ref(false);
  const loading = ref(false);
  const error = shallowRef<unknown>(null);
  let lastRequest = 0;

  function clear() {
    view.value = null;
    answer.value = null;
    result.value = null;
  }

  async function load(id: string) {
    lastRequest = lastRequest + 1;
    const request = lastRequest;
    loading.value = true;
    error.value = null;
    isUnsupported.value = false;
    try {
      const { data } = await apolloClient.query({
        query: GetSolutionQuery,
        variables: { id: id },
        fetchPolicy: "network-only",
      });
      const solution = data.getTaskSolution;
      const task = solution.task;
      if (solution.__typename !== "SolutionGraph" || !task || task.__typename !== "TaskGraph") {
        if (request === lastRequest) {
          clear();
          isUnsupported.value = true;
        }
        return;
      }
      if (request !== lastRequest) {
        return;
      }
      const taskView = toTaskView(task);
      if (taskView === null) {
        clear();
        isUnsupported.value = true;
        return;
      }
      view.value = taskView;
      if (solution.graphs.length > 0) {
        answer.value = fromBackendGraph(solution.graphs[0]).graph;
      } else {
        answer.value = null;
      }
      result.value = toCheckResult(solution.isCorrect, solution.pluginResults ?? [], taskView);
    } catch (caught) {
      if (request === lastRequest) {
        clear();
        error.value = caught;
      }
    } finally {
      if (request === lastRequest) {
        loading.value = false;
      }
    }
  }

  return { view, answer, result, isUnsupported, loading, error, load };
}
