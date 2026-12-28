import { ref } from "vue";
import { useRouter } from "vue-router";
import { handOffAnswer, loadSolutionGraph } from "@/widgets/task-view";
import type { TaskGroup } from "./solutionList";

export function useContinueTask() {
  const router = useRouter();
  const continuing = ref("");

  async function continueFrom(group: TaskGroup) {
    if (continuing.value !== "" || group.taskId === null) {
      return;
    }
    continuing.value = group.key;
    const graph = await loadSolutionGraph(group.lastId);
    if (graph !== null) {
      handOffAnswer(group.taskId, graph);
    }
    continuing.value = "";
    router.push({ name: "task", params: { id: group.taskId } });
  }

  return { continuing, continueFrom };
}
