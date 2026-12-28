import { ref, watch } from "vue";
import { browserStorage, clearDraft, loadDraft, saveDraft } from "../lib/savedDraft";
import type { EditableTask } from "./editDraft";
import { createTaskDraft, type TaskDraft } from "./taskDraft";

export function useDraft(editTask: EditableTask | null) {
  const storage = editTask === null ? browserStorage() : null;
  const draft = ref(startDraft());
  const isSaving = ref(storage !== null);
  const savePulse = ref(0);

  function startDraft(): TaskDraft {
    if (editTask !== null) {
      return structuredClone(editTask.draft);
    }
    return loadDraft(storage) ?? createTaskDraft();
  }

  function reset() {
    clearDraft(storage);
    draft.value = createTaskDraft();
  }

  watch(
    draft,
    (value) => {
      isSaving.value = saveDraft(storage, value);
      savePulse.value = savePulse.value + 1;
    },
    { deep: true },
  );

  return { draft, isSaving, savePulse, reset };
}
