import { computed, ref, watch, type Ref } from "vue";
import { addNewById } from "@/shared/lib/uniqueById";
import { placeholderExamples } from "./searchMotion";
import { popularCategories, type TaskListItem } from "./taskList";

const SEEN_LIMIT = 300;
const CHIP_CATEGORIES = 8;
const SIDE_CATEGORIES = 14;
const EXAMPLES = 4;

export function useSeenTasks(tasks: Ref<TaskListItem[]>) {
  const seen = ref<TaskListItem[]>([]);
  const examples = ref<string[]>([]);
  const chipCategories = computed(() => popularCategories(seen.value, CHIP_CATEGORIES));
  const sideCategories = computed(() => popularCategories(seen.value, SIDE_CATEGORIES));

  watch(tasks, (list) => {
    seen.value = addNewById(seen.value, list).slice(-SEEN_LIMIT);
    if (examples.value.length === 0) {
      examples.value = placeholderExamples(seen.value, EXAMPLES);
    }
  });

  return { examples, chipCategories, sideCategories };
}
