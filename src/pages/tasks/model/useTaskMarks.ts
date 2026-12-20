import { ref } from "vue";
import { apolloClient, readCached } from "@/shared/api";
import { GetMyTaskMarksQuery } from "../api/getMyMarks";
import { taskMarks, type SolutionMarkItem, type TaskMark } from "./taskMarks";

export const MARKS_PAGE_SIZE = 100;
export const MARKS_MAX_PAGES = 10;

function marksVariables(authorId: string, page: number) {
  return { authorId, page, pageSize: MARKS_PAGE_SIZE };
}

function cachedMarkItems(authorId: string): SolutionMarkItem[] {
  const items: SolutionMarkItem[] = [];
  for (let page = 0; page < MARKS_MAX_PAGES; page++) {
    const cached = readCached(GetMyTaskMarksQuery, marksVariables(authorId, page));
    if (cached === null) {
      break;
    }
    const response = cached.getAllTaskSolutions;
    items.push(...(response.items ?? []).map(({ isCorrect, task }) => ({ isCorrect, task })));
    if (response.pagination?.hasNext !== true) {
      break;
    }
  }
  return items;
}

export function useTaskMarks() {
  const marks = ref<Record<string, TaskMark>>({});
  let loadedFor = "";

  async function load(authorId: string) {
    if (authorId === "" || loadedFor === authorId) {
      return;
    }
    loadedFor = authorId;
    marks.value = taskMarks(cachedMarkItems(authorId));
    const items: SolutionMarkItem[] = [];
    try {
      for (let page = 0; page < MARKS_MAX_PAGES; page++) {
        const { data } = await apolloClient.query({
          query: GetMyTaskMarksQuery,
          variables: marksVariables(authorId, page),
          fetchPolicy: "network-only",
        });
        const response = data.getAllTaskSolutions;
        items.push(...(response.items ?? []).map(({ isCorrect, task }) => ({ isCorrect, task })));
        if (response.pagination?.hasNext !== true) {
          break;
        }
      }
      marks.value = taskMarks(items);
    } catch {
      return;
    }
  }

  return { marks, load };
}
