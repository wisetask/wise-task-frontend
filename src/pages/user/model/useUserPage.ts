import { computed, ref, shallowRef } from "vue";
import { GetProfileQuery } from "@/entities/user";
import { apolloClient } from "@/shared/api";
import { GetUserSolutionsQuery } from "../api/getUserSolutions";
import { groupByTask, solvedCount, type UserSolution } from "../lib/taskAttempts";

export const PAGE_SIZE = 50;

export interface UserProfile {
  email: string;
  firstName: string;
  lastName: string;
  patronymic: string | null;
  role: string;
}

interface SolutionItem {
  id: string;
  isCorrect: boolean;
  task?: { id: string; name: string; category: string } | null;
}

function toUserSolution(item: SolutionItem): UserSolution {
  if (!item.task) {
    return {
      id: item.id,
      isCorrect: item.isCorrect,
      taskId: "",
      taskName: "Удалённая задача",
      category: "",
    };
  }
  return {
    id: item.id,
    isCorrect: item.isCorrect,
    taskId: item.task.id,
    taskName: item.task.name,
    category: item.task.category,
  };
}

export function useUserPage(userId: string) {
  const profile = shallowRef<UserProfile | null>(null);
  const solutions = ref<UserSolution[]>([]);
  const totalCount = ref(0);
  const hasMore = ref(false);
  const loading = ref(false);
  const loadingMore = ref(false);
  const error = shallowRef<unknown>(null);
  const moreError = shallowRef<unknown>(null);
  let nextPage = 0;

  const groups = computed(() => groupByTask(solutions.value));
  const solved = computed(() => solvedCount(groups.value));

  async function loadSolutionsPage() {
    const { data } = await apolloClient.query({
      query: GetUserSolutionsQuery,
      variables: { authorId: userId, page: nextPage, pageSize: PAGE_SIZE },
      fetchPolicy: "network-only",
    });
    const page = data.getAllTaskSolutions;
    const items = page.items ?? [];
    for (const item of items) {
      solutions.value.push(toUserSolution(item));
    }
    hasMore.value = false;
    totalCount.value = solutions.value.length;
    if (page.pagination) {
      hasMore.value = page.pagination.hasNext === true;
      if (typeof page.pagination.totalCount === "number") {
        totalCount.value = page.pagination.totalCount;
      }
    }
    nextPage += 1;
  }

  async function load() {
    loading.value = true;
    error.value = null;
    profile.value = null;
    solutions.value = [];
    nextPage = 0;
    try {
      const { data } = await apolloClient.query({
        query: GetProfileQuery,
        variables: { id: userId },
        fetchPolicy: "network-only",
      });
      const loaded = data.getProfile;
      profile.value = {
        email: loaded.email,
        firstName: loaded.firstName,
        lastName: loaded.lastName,
        patronymic: loaded.patronymic ?? null,
        role: loaded.profileRole,
      };
      await loadSolutionsPage();
    } catch (caught) {
      error.value = caught;
    } finally {
      loading.value = false;
    }
  }

  async function loadMore() {
    loadingMore.value = true;
    moreError.value = null;
    try {
      await loadSolutionsPage();
    } catch (caught) {
      moreError.value = caught;
    } finally {
      loadingMore.value = false;
    }
  }

  return {
    profile,
    groups,
    solved,
    totalCount,
    hasMore,
    loading,
    loadingMore,
    error,
    moreError,
    load,
    loadMore,
  };
}
