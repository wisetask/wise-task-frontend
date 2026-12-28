import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { checkAccess, useUserStore } from "@/entities/user";
import { loadLibraryGraph, type LibraryGraph } from "@/widgets/graph-library";

interface LibraryImport {
  hasGraph: () => boolean;
  insert: (item: LibraryGraph) => void;
}

export function useLibraryImport({ hasGraph, insert }: LibraryImport) {
  const route = useRoute();
  const router = useRouter();
  const userStore = useUserStore();
  const pending = ref<LibraryGraph | null>(null);
  const error = ref("");
  const attempt = ref(0);

  const canUseLibrary = computed(
    () =>
      (route.name === "constructor" || route.name === "task-edit") &&
      checkAccess(userStore.user, route.meta) === "allow",
  );
  const graphId = computed(() => {
    const id = route.query.graph;
    return route.name === "constructor" && typeof id === "string" && id !== "" ? id : null;
  });

  function dismiss() {
    if (graphId.value === null) {
      return;
    }
    const query = Object.assign({}, route.query);
    delete query.graph;
    void router.replace({ path: route.path, query, hash: route.hash });
  }

  function accept(item: LibraryGraph) {
    insert(item);
    dismiss();
  }

  function retry() {
    attempt.value = attempt.value + 1;
  }

  watch(
    [graphId, canUseLibrary, attempt],
    async ([id, isAllowed], _previous, onCleanup) => {
      pending.value = null;
      error.value = "";
      if (id === null || !isAllowed) {
        return;
      }
      let active = true;
      onCleanup(() => {
        active = false;
      });
      try {
        const item = await loadLibraryGraph(id);
        if (!active) {
          return;
        }
        if (item === null) {
          error.value = "Граф из библиотеки не найден.";
        } else if (hasGraph()) {
          pending.value = item;
        } else {
          accept(item);
        }
      } catch {
        if (active) {
          error.value = "Не получилось загрузить граф из библиотеки.";
        }
      }
    },
    { immediate: true },
  );

  return { canUseLibrary, pending, error, accept, dismiss, retry };
}
