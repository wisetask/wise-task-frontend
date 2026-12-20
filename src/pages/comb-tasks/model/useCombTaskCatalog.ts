import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useCombTaskStorage, type TaskAst } from "@/entities/combinatorics";
import {
  DEFAULT_PAGE_SIZE,
  emptyCombFilter,
  extractPopularCategories,
  filterAndPaginateTasks,
  filterFromQuery,
  pageFromQuery,
  queryFromState,
  type CombStatusFilter,
  type CombTaskFilter,
} from "./combTaskList";

const SOLVED_KEY = "wt:comb-solved-ids";
const TRIED_KEY = "wt:comb-tried-ids";
const RECENT_KEY = "wt:comb-recent-tasks";
const MAX_RECENT = 6;

export interface RecentCombTask {
  id: string;
  name: string;
}

function readIdSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, set: ReadonlySet<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

function readRecentList(): RecentCombTask[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as RecentCombTask[]) : [];
  } catch {
    return [];
  }
}

function writeRecentList(items: RecentCombTask[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

const solvedIds = ref<Set<string>>(readIdSet(SOLVED_KEY));
const triedIds = ref<Set<string>>(readIdSet(TRIED_KEY));
const recentTasks = ref<RecentCombTask[]>(readRecentList());

export function markCombTaskTried(id: string): void {
  if (solvedIds.value.has(id) || triedIds.value.has(id)) return;
  const next = new Set(triedIds.value);
  next.add(id);
  triedIds.value = next;
  writeIdSet(TRIED_KEY, next);
}

export function markCombTaskSolved(id: string): void {
  if (!solvedIds.value.has(id)) {
    const next = new Set(solvedIds.value);
    next.add(id);
    solvedIds.value = next;
    writeIdSet(SOLVED_KEY, next);
  }
  if (triedIds.value.has(id)) {
    const nextTried = new Set(triedIds.value);
    nextTried.delete(id);
    triedIds.value = nextTried;
    writeIdSet(TRIED_KEY, nextTried);
  }
}

export function pushRecentCombTask(task: { id: string; name: string }): void {
  const filtered = recentTasks.value.filter((t) => t.id !== task.id);
  const next = [{ id: task.id, name: task.name }, ...filtered].slice(0, MAX_RECENT);
  recentTasks.value = next;
  writeRecentList(next);
}

export function clearRecentCombTasks(): void {
  recentTasks.value = [];
  writeRecentList([]);
}

export function useCombTaskCatalog(pageSize = DEFAULT_PAGE_SIZE) {
  const route = useRoute();
  const router = useRouter();
  const storage = useCombTaskStorage();

  const filter = ref<CombTaskFilter>(filterFromQuery(route.query));
  const currentPage = ref<number>(pageFromQuery(route.query));
  const paginationMode = ref<"paged" | "append">("paged");

  const categories = computed(() => extractPopularCategories(storage.tasks.value, 14));

  const result = computed(() =>
    filterAndPaginateTasks(
      storage.tasks.value,
      filter.value,
      solvedIds.value,
      currentPage.value,
      pageSize,
      paginationMode.value,
    ),
  );

  const visibleTasks = computed(() => result.value.items);
  const pagination = computed(() => result.value.pagination);

  const allMatchingTasks = computed(() => {
    return filterAndPaginateTasks(
      storage.tasks.value,
      filter.value,
      solvedIds.value,
      1,
      Number.MAX_SAFE_INTEGER,
      "paged",
    ).items;
  });

  function syncUrl() {
    router.replace({ query: queryFromState(filter.value, currentPage.value) });
  }

  function setCategory(category: string) {
    filter.value.category = filter.value.category.trim() === category ? "" : category;
    currentPage.value = 1;
    paginationMode.value = "paged";
    syncUrl();
  }

  function setStatus(status: CombStatusFilter) {
    filter.value.status = status;
    currentPage.value = 1;
    paginationMode.value = "paged";
    syncUrl();
  }

  function resetAllFilters() {
    filter.value = emptyCombFilter();
    currentPage.value = 1;
    paginationMode.value = "paged";
    syncUrl();
  }

  function goToPage(page: number) {
    paginationMode.value = "paged";
    currentPage.value = Math.min(Math.max(1, page), pagination.value.totalPages);
    syncUrl();
  }

  function loadMoreAppend() {
    if (!pagination.value.hasNext) return;
    paginationMode.value = "append";
    currentPage.value = pagination.value.page + 1;
  }

  function pickRandomMatchingTask(excludeId?: string): TaskAst | null {
    const pool = allMatchingTasks.value;
    if (pool.length === 0) return null;
    const candidates = excludeId && pool.length > 1 ? pool.filter((t) => t.id !== excludeId) : pool;
    return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
  }

  function getTaskMark(id: string): "solved" | "tried" | undefined {
    if (solvedIds.value.has(id)) return "solved";
    if (triedIds.value.has(id)) return "tried";
    return undefined;
  }

  watch(
    () => filter.value.query,
    () => {
      currentPage.value = 1;
      paginationMode.value = "paged";
      syncUrl();
    },
  );

  onMounted(() => {
    storage.whenReady();
  });

  return {
    isReady: storage.isReady,
    totalCatalogCount: computed(() => storage.tasks.value.length),
    filter,
    categories,
    visibleTasks,
    pagination,
    allMatchingCount: computed(() => allMatchingTasks.value.length),
    solvedIds,
    triedIds,
    recentTasks,
    getTaskMark,
    setCategory,
    setStatus,
    resetAllFilters,
    goToPage,
    loadMoreAppend,
    pickRandomMatchingTask,
    clearRecentCombTasks,
  };
}
