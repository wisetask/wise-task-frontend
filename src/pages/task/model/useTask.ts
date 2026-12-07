import { ref, shallowRef } from "vue";
import { apolloClient } from "@/shared/api";
import { toTaskView, type TaskView } from "@/widgets/task-view";
import { GetTaskQuery } from "../api/getTask";

export function useTask() {
  const view = shallowRef<TaskView | null>(null);
  const authorId = ref("");
  const isUnsupported = ref(false);
  const loading = ref(false);
  const error = shallowRef<unknown>(null);
  let lastRequest = 0;

  async function load(id: string) {
    lastRequest = lastRequest + 1;
    const request = lastRequest;
    loading.value = true;
    error.value = null;
    view.value = null;
    authorId.value = "";
    isUnsupported.value = false;
    try {
      const { data } = await apolloClient.query({
        query: GetTaskQuery,
        variables: { id: id },
        fetchPolicy: "network-only",
      });
      if (request !== lastRequest) {
        return;
      }
      const task = data.getTask;
      authorId.value = task.author ? task.author.id : "";
      const result = toTaskView(task);
      if (result === null) {
        isUnsupported.value = true;
      } else {
        view.value = result;
      }
    } catch (caught) {
      if (request === lastRequest) {
        error.value = caught;
      }
    } finally {
      if (request === lastRequest) {
        loading.value = false;
      }
    }
  }

  return { view, authorId, isUnsupported, loading, error, load };
}
