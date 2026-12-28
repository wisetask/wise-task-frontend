import { onScopeDispose, reactive, ref, shallowRef } from "vue";
import { apolloClient, readCached } from "@/shared/api";
import { GetLibraryGraphs, readLibraryGraph, type LibraryGraph } from "../api/graphs";
import type { LibraryFilters } from "./filters";

export const LIBRARY_PAGE_SIZE = 24;

interface LoadedPages {
  items: LibraryGraph[];
  pages: number;
  hasNext: boolean;
}

function pageVariables(filters: LibraryFilters, userId: string | undefined, page: number) {
  return {
    request: {
      pagination: { page, pageSize: LIBRARY_PAGE_SIZE },
      filter: {
        isNamed: true,
        name: filters.name || undefined,
        authorId: filters.mine ? userId : undefined,
        vertexCount: filters.vertices ?? undefined,
        isDirect: filters.direction === "all" ? undefined : filters.direction === "directed",
      },
    },
  };
}

function cachedPages(filters: LibraryFilters, userId: string | undefined): LoadedPages {
  const loaded: LoadedPages = { items: [], pages: 0, hasNext: true };
  while (loaded.pages < filters.pages && loaded.hasNext) {
    const cached = readCached(GetLibraryGraphs, pageVariables(filters, userId, loaded.pages));
    if (cached === null) {
      break;
    }
    loaded.items.push(...(cached.getAllGraphs.items ?? []).map(readLibraryGraph));
    loaded.hasNext = cached.getAllGraphs.pagination?.hasNext === true;
    loaded.pages = loaded.pages + 1;
  }
  return loaded;
}

export function useLibraryList() {
  const items = shallowRef<LibraryGraph[]>([]);
  const loading = ref(false);
  const failed = ref(false);
  const hasNext = ref(true);
  let shownPages = 0;
  let request = 0;

  onScopeDispose(() => {
    request = request + 1;
  });

  function show(loaded: LoadedPages) {
    items.value = loaded.items;
    hasNext.value = loaded.hasNext;
    shownPages = loaded.pages;
  }

  async function load(filters: LibraryFilters, userId: string | undefined, reset: boolean) {
    request = request + 1;
    const current = request;
    if (reset) {
      show(cachedPages(filters, userId));
    }
    const isRefresh = reset && items.value.length > 0;
    let loaded: LoadedPages = reset
      ? { items: [], pages: 0, hasNext: true }
      : { items: items.value, pages: shownPages, hasNext: hasNext.value };
    failed.value = false;
    loading.value = !isRefresh;
    try {
      while (loaded.pages < filters.pages && loaded.hasNext) {
        const { data } = await apolloClient.query({
          query: GetLibraryGraphs,
          variables: pageVariables(filters, userId, loaded.pages),
          fetchPolicy: "network-only",
        });
        if (current !== request) {
          return;
        }
        const response = data.getAllGraphs;
        loaded = {
          items: loaded.items.concat((response.items ?? []).map(readLibraryGraph)),
          pages: loaded.pages + 1,
          hasNext: response.pagination?.hasNext === true,
        };
        if (!isRefresh) {
          show(loaded);
        }
      }
      if (isRefresh) {
        show(loaded);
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
