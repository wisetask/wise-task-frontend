import { computed, ref, watch, type Ref } from "vue";
import {
  attemptsText,
  groupCategories,
  groupMatches,
  groupsFoundText,
  type SolutionFilter,
  type TaskGroup,
} from "./solutionList";

export const STEP = 20;
const CATEGORIES = 12;

export function useSolutionFilter(groups: Ref<TaskGroup[]>) {
  const filter = ref<SolutionFilter>("all");
  const query = ref("");
  const category = ref("");
  const shownCount = ref(STEP);

  const filtered = computed(() =>
    groups.value.filter((group) => groupMatches(group, filter.value, query.value, category.value)),
  );
  const visible = computed(() => filtered.value.slice(0, shownCount.value));
  const hasMore = computed(() => filtered.value.length > shownCount.value);
  const categories = computed(() => groupCategories(groups.value, CATEGORIES));
  const searching = computed(() => query.value.trim() !== "" || category.value !== "");
  const foundText = computed(() => {
    const attempts = filtered.value.reduce((sum, group) => sum + group.attempts.length, 0);
    return groupsFoundText(filtered.value.length) + ", " + attemptsText(attempts);
  });

  function pickCategory(name: string) {
    category.value = category.value === name ? "" : name;
  }

  function showMore() {
    if (hasMore.value) {
      shownCount.value = shownCount.value + STEP;
    }
  }

  watch([filter, query, category], () => {
    shownCount.value = STEP;
  });

  return {
    filter,
    query,
    category,
    filtered,
    visible,
    hasMore,
    categories,
    searching,
    foundText,
    pickCategory,
    showMore,
  };
}
