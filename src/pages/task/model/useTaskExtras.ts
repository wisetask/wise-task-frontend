import { shallowRef } from "vue";
import { apolloClient } from "@/shared/api";
import { GetNextTasksQuery } from "../api/getNextTasks";
import { pickNextTask, type TaskLink } from "./nextTask";

export const NEXT_POOL_SIZE = 30;

export function useNextTask() {
  const next = shallowRef<TaskLink | null>(null);

  async function load(currentId: string, category: string) {
    next.value = null;
    try {
      const { data } = await apolloClient.query({
        query: GetNextTasksQuery,
        variables: {
          category: category.trim() === "" ? null : category.trim(),
          pageSize: NEXT_POOL_SIZE,
        },
      });
      const items: TaskLink[] = [];
      for (const item of data.getAllTasks.items ?? []) {
        items.push({ id: item.id, name: item.name });
      }
      next.value = pickNextTask(items, currentId, Math.random());
    } catch {
      next.value = null;
    }
  }

  return { next, load };
}
