import { ref, shallowRef } from "vue";
import { apolloClient } from "@/shared/api";
import { GetTaskForEditQuery } from "../api/getTaskForEdit";
import { editableTask, type EditableTask } from "./editDraft";

export function useEditTask() {
  const task = shallowRef<EditableTask | null>(null);
  const authorId = ref("");
  const isUnsupported = ref(false);
  const loading = ref(false);
  const error = shallowRef<unknown>(null);

  async function load(id: string) {
    loading.value = true;
    error.value = null;
    task.value = null;
    isUnsupported.value = false;
    try {
      const { data } = await apolloClient.query({
        query: GetTaskForEditQuery,
        variables: { id: id },
        fetchPolicy: "network-only",
      });
      const loaded = data.getTask;
      authorId.value = loaded.author ? loaded.author.id : "";
      if (loaded.__typename !== "TaskGraph") {
        isUnsupported.value = true;
        return;
      }
      task.value = editableTask({
        id: loaded.id,
        name: loaded.name,
        description: loaded.description,
        category: loaded.category,
        isPublic: loaded.isPublic,
        isHiddenMistake: loaded.isHiddenMistake,
        graphType: loaded.graphType,
        rule: loaded.rule,
        graph: loaded.graph,
        conditions: loaded.conditions,
      });
    } catch (caught) {
      error.value = caught;
    } finally {
      loading.value = false;
    }
  }

  return { task, authorId, isUnsupported, loading, error, load };
}
