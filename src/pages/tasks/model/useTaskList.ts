import { ref, shallowRef } from "vue";
import { apolloClient, readCached, type QueryData } from "@/shared/api";
import { rememberThumbGraph } from "@/widgets/task-view";
import { GetTasksQuery } from "../api/getTasks";
import { filterValue, toListItem, type TaskFilter, type TaskListItem } from "./taskList";

export const PAGE_SIZE = 20;

type TasksPage = QueryData<typeof GetTasksQuery>["getAllTasks"];

function taskVariables(filter: TaskFilter, page: number, pageSize: number) {
  return {
    page,
    pageSize,
    name: filterValue(filter.name),
    category: filterValue(filter.category),
  };
}

function sameTasks(left: TaskListItem[], right: TaskListItem[]): boolean {
  return left.length === right.length && left.every((task, index) => task.id === right[index].id);
}

export function useTaskList() {
  const tasks = ref<TaskListItem[]>([]);
  const totalCount = ref<number | null>(null);
  const hasNext = ref(false);
  const loading = ref(false);
  const error = shallowRef<unknown>(null);
  const generation = ref(0);
  let nextPage = 0;
  let lastRequest = 0;

  function showPage(response: TasksPage, page: number) {
    const items = (response.items ?? []).map((item) => {
      rememberThumbGraph(item.id, item.__typename === "TaskGraph" ? item.graph : null);
      return toListItem(item);
    });
    if (page === 0) {
      if (!sameTasks(tasks.value, items)) {
        generation.value = generation.value + 1;
      }
      tasks.value = items;
    } else {
      tasks.value = tasks.value.concat(items);
    }
    hasNext.value = response.pagination?.hasNext === true;
    totalCount.value = response.pagination?.totalCount ?? null;
    nextPage = page + 1;
  }

  async function loadPage(filter: TaskFilter, page: number) {
    lastRequest = lastRequest + 1;
    const request = lastRequest;
    loading.value = true;
    error.value = null;
    const variables = taskVariables(filter, page, PAGE_SIZE);
    if (page === 0) {
      const cached = readCached(GetTasksQuery, variables);
      if (cached !== null) {
        showPage(cached.getAllTasks, 0);
      }
    }
    try {
      const { data } = await apolloClient.query({
        query: GetTasksQuery,
        variables,
        fetchPolicy: "network-only",
      });
      if (request !== lastRequest) {
        return;
      }
      showPage(data.getAllTasks, page);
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

  async function pickRandom(filter: TaskFilter): Promise<TaskListItem | null> {
    const total = totalCount.value;
    if (total === null || total === 0) {
      return null;
    }
    const index = Math.floor(Math.random() * total);
    try {
      const { data } = await apolloClient.query({
        query: GetTasksQuery,
        variables: taskVariables(filter, index, 1),
        fetchPolicy: "network-only",
      });
      const items = data.getAllTasks.items ?? [];
      if (items.length === 0) {
        return null;
      }
      return toListItem(items[0]);
    } catch {
      return null;
    }
  }

  function search(filter: TaskFilter) {
    return loadPage(filter, 0);
  }

  function loadMore(filter: TaskFilter) {
    return loadPage(filter, nextPage);
  }

  return { tasks, totalCount, hasNext, loading, error, generation, search, loadMore, pickRandom };
}
