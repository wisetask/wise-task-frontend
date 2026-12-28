import { ref } from "vue";
import { apolloClient } from "@/shared/api";
import { DeleteTaskMutation } from "../api/deleteTask";
import { deleteErrorText } from "./taskDelete";

export function useDeleteTask(taskId: () => string, onDeleted: () => void) {
  const confirming = ref(false);
  const deleting = ref(false);
  const errorText = ref("");

  async function remove() {
    deleting.value = true;
    errorText.value = "";
    try {
      await apolloClient.mutate({ mutation: DeleteTaskMutation, variables: { id: taskId() } });
      onDeleted();
    } catch (caught) {
      errorText.value = deleteErrorText(caught);
      confirming.value = false;
    } finally {
      deleting.value = false;
    }
  }

  return { confirming, deleting, errorText, remove };
}
