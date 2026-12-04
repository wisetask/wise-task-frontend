import { onScopeDispose, reactive, ref, shallowRef } from "vue";
import { apolloClient } from "@/shared/api";
import { GetLibraryGraphs, readLibraryGraph, type LibraryGraph } from "../api/graphs";
import type { LibraryFilters } from "./filters";

export const LIBRARY_PAGE_SIZE = 24;

export function useLibraryList() {
  const items = shallowRef<LibraryGraph[]>([]);
  const loading = ref(false);
  const failed = ref(false);
  const hasNext = ref(true);
  let nextPage = 0;
  let request = 0;

  onScopeDispose(() => {
    request = request + 1;
  });

  async function load(filters: LibraryFilters, userId: string | undefined, reset: boolean) {
    request = request + 1;
    const current = request;
    if (reset) {
      items.value = [];
      nextPage = 0;
      hasNext.value = true;
    }
    failed.value = false;
    loading.value = true;
    let authorId: string | undefined;
    if (filters.mine) {
      authorId = userId;
    }
    let isDirect: boolean | undefined;
    if (filters.direction !== "all") {
      isDirect = filters.direction === "directed";
    }
    try {
      while (nextPage < filters.pages && hasNext.value) {
        const result = await apolloClient.query({
          query: GetLibraryGraphs,
          variables: {
            request: {
              pagination: { page: nextPage, pageSize: LIBRARY_PAGE_SIZE },
              filter: {
                isNamed: true,
                name: filters.name || undefined,
                authorId: authorId,
                vertexCount: filters.vertices ?? undefined,
                isDirect: isDirect,
              },
            },
          },
          fetchPolicy: "no-cache",
        });
        if (current !== request) {
          return;
        }
        const response = result.data.getAllGraphs;
        items.value = items.value.concat((response.items ?? []).map(readLibraryGraph));
        hasNext.value = response.pagination?.hasNext === true;
        nextPage = nextPage + 1;
      }
    } catch {
      if (current === request) {
        failed.value = true;
      }
    } finally {
      if (current === request) {
        loading.value = false;
      }
    }
  }

  return reactive({ items, loading, failed, hasNext, load });
}
