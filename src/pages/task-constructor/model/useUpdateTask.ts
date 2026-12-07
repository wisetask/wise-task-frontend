import { useMutation } from "@vue/apollo-composable";
import { createId } from "@/shared/lib/createId";
import { UpdateTaskGraphMutation } from "../api/updateTask";
import type { EditableTask } from "./editDraft";
import { toTaskGraphInput } from "./taskInput";
import type { TaskDraft } from "./taskDraft";

export function useUpdateTask() {
  const { mutate, loading, error } = useMutation(UpdateTaskGraphMutation, { throws: "never" });

  async function updateTask(task: EditableTask, draft: TaskDraft): Promise<boolean> {
    const input = toTaskGraphInput(draft);
    input.id = task.id;
    input.isHiddenMistake = task.isHiddenMistake;
    if (input.graph !== null) {
      input.graph.id = createId();
    }
    const result = await mutate({ task: input });
    return Boolean(result?.data?.updateTaskGraph);
  }

  return { updateTask, loading, error };
}
