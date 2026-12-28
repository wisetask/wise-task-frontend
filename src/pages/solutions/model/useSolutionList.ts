import { ref, shallowRef } from "vue";
import { apolloClient, readCached, type QueryData } from "@/shared/api";
import { rememberThumbGraph } from "@/widgets/task-view";
import { GetMySolutionsQuery } from "../api/getSolutions";
import { toSolutionItem, type SolutionListItem } from "./solutionList";

export const PAGE_SIZE = 100;
export const MAX_PAGES = 10;

type SolutionsPage = QueryData<typeof GetMySolutionsQuery>["getAllTaskSolutions"];

function solutionVariables(authorId: string, page: number) {
  return { authorId, isCorrect: null, page, pageSize: PAGE_SIZE };
}

function pageItems(response: SolutionsPage): SolutionListItem[] {
  return (response.items ?? []).map((item) => {
    const task = item.task;
    if (task) {
      rememberThumbGraph(task.id, task.__typename === "TaskGraph" ? task.graph : null);
    }
    return toSolutionItem(item);
  });
}

function cachedSolutions(authorId: string): SolutionListItem[] {
  const items: SolutionListItem[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const cached = readCached(GetMySolutionsQuery, solutionVariables(authorId, page));
    if (cached === null) {
      break;
    }
    items.push(...pageItems(cached.getAllTaskSolutions));
    if (cached.getAllTaskSolutions.pagination?.hasNext !== true) {
      break;
    }
  }
  return items;
}

export function useSolutionList() {
  const solutions = shallowRef<SolutionListItem[]>([]);
  const loading = ref(false);
  const error = shallowRef<unknown>(null);
  const cut = ref(false);
  let lastRequest = 0;

  async function load(authorId: string) {
    lastRequest = lastRequest + 1;
    const request = lastRequest;
    loading.value = true;
    error.value = null;
    cut.value = false;
    const cached = cachedSolutions(authorId);
    if (cached.length > 0) {
      solutions.value = cached;
    }
    const items: SolutionListItem[] = [];
    try {
      for (let page = 0; page < MAX_PAGES; page++) {
        const { data } = await apolloClient.query({
          query: GetMySolutionsQuery,
          variables: solutionVariables(authorId, page),
          fetchPolicy: "network-only",
        });
        if (request !== lastRequest) {
          return;
        }
        const response = data.getAllTaskSolutions;
        items.push(...pageItems(response));
        if (cached.length <= items.length || response.pagination?.hasNext !== true) {
          solutions.value = items.slice();
        }
        if (response.pagination?.hasNext !== true) {
          break;
        }
        if (page === MAX_PAGES - 1) {
          cut.value = true;
        }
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

  return { solutions, loading, error, cut, load };
}
