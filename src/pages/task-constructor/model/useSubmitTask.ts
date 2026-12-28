import { computed, ref, watch, type Ref } from "vue";
import { useUserStore } from "@/entities/user";
import { createErrorMessage } from "../lib/createError";
import { draftSnapshot, type EditableTask } from "./editDraft";
import { draftProblems, type TaskDraft } from "./taskDraft";
import { useCreateTask, type CreatedTask } from "./useCreateTask";
import { useUpdateTask } from "./useUpdateTask";

interface SubmitEvents {
  onProblems: () => void;
  onCreated: () => void;
  onUpdated: (task: EditableTask, sentSnapshot: string) => void;
}

export function useSubmitTask(
  draft: Ref<TaskDraft>,
  editTask: EditableTask | null,
  { onProblems, onCreated, onUpdated }: SubmitEvents,
) {
  const userStore = useUserStore();
  const { createTask, loading: isCreating, error: createError } = useCreateTask();
  const { updateTask, loading: isUpdating, error: updateError } = useUpdateTask();
  const createdTask = ref<CreatedTask | null>(null);
  const shownProblems = ref<string[]>([]);
  const needsSignIn = ref(false);

  const problems = computed(() => draftProblems(draft.value));
  const isSubmitting = computed(() => isCreating.value || isUpdating.value);
  const errorMessage = computed(() =>
    editTask === null
      ? createErrorMessage(createError.value)
      : createErrorMessage(updateError.value, true),
  );

  function hideNotices() {
    createdTask.value = null;
    shownProblems.value = [];
    needsSignIn.value = false;
  }

  async function submit() {
    hideNotices();
    if (problems.value.length > 0) {
      shownProblems.value = problems.value;
      onProblems();
      return;
    }
    if (!userStore.isLoggedIn) {
      needsSignIn.value = true;
      return;
    }
    if (editTask !== null) {
      const sentSnapshot = draftSnapshot(draft.value);
      if (await updateTask(editTask, draft.value)) {
        onUpdated(editTask, sentSnapshot);
      }
      return;
    }
    const task = await createTask(draft.value);
    if (task !== null) {
      onCreated();
      createdTask.value = task;
    }
  }

  watch(problems, (newProblems) => {
    if (shownProblems.value.length > 0) {
      shownProblems.value = newProblems;
    }
  });

  return {
    problems,
    createdTask,
    shownProblems,
    needsSignIn,
    isSubmitting,
    errorMessage,
    hideNotices,
    submit,
  };
}
