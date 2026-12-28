import { computed, onBeforeUnmount, ref, watch, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  emptyFilter,
  filterFromQuery,
  isSameFilter,
  queryFromFilter,
  type TaskFilter,
} from "./taskList";

export const SEARCH_DELAY = 350;

export function useTaskSearch(loading: Ref<boolean>, search: (filter: TaskFilter) => void) {
  const route = useRoute();
  const router = useRouter();
  const filter = ref<TaskFilter>(filterFromQuery(route.query));
  const appliedFilter = ref<TaskFilter>(emptyFilter());
  const searching = ref(false);
  const activeCategory = computed(() => filter.value.category.trim());
  let timer = 0;

  function runSearch() {
    window.clearTimeout(timer);
    appliedFilter.value = { name: filter.value.name, category: filter.value.category };
    router.replace({ query: queryFromFilter(filter.value) });
    searching.value = true;
    search(appliedFilter.value);
  }

  function scheduleSearch() {
    window.clearTimeout(timer);
    if (isSameFilter(filter.value, appliedFilter.value)) {
      return;
    }
    timer = window.setTimeout(runSearch, SEARCH_DELAY);
  }

  function clearName() {
    filter.value.name = "";
    runSearch();
  }

  function clearCategory() {
    filter.value.category = "";
    runSearch();
  }

  function pickCategory(category: string) {
    filter.value.category = activeCategory.value === category ? "" : category;
    runSearch();
  }

  function resetFilter() {
    filter.value = emptyFilter();
    runSearch();
  }

  watch([() => filter.value.name, () => filter.value.category], scheduleSearch);

  watch(loading, (value) => {
    if (!value) {
      searching.value = false;
    }
  });

  onBeforeUnmount(() => {
    window.clearTimeout(timer);
  });

  return {
    filter,
    appliedFilter,
    activeCategory,
    searching,
    runSearch,
    clearName,
    clearCategory,
    pickCategory,
    resetFilter,
  };
}
