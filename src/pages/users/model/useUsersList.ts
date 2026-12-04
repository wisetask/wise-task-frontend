import { computed, onScopeDispose, ref, shallowRef } from "vue";
import { getUsersPage } from "../api/profiles";
import { queryFromUsers, usersFromQuery, type UsersQuery } from "../lib/usersQuery";

const PAGE_SIZE = 20;

export function useUsersList() {
  const result = shallowRef<Awaited<ReturnType<typeof getUsersPage>> | null>(null);
  const users = computed(() => result.value?.items ?? []);
  const pagination = computed(() => result.value?.pagination ?? null);
  const loading = ref(false);
  const error = ref(false);
  const pendingPages = new Map<string, ReturnType<typeof getUsersPage>>();
  let requestedQuery = usersFromQuery({});
  let lastRequest = 0;

  onScopeDispose(() => {
    lastRequest += 1;
  });

  function invalidatePendingPages() {
    pendingPages.clear();
  }

  async function loadPage(query: UsersQuery = requestedQuery) {
    requestedQuery = query;
    const request = ++lastRequest;
    const key = JSON.stringify(queryFromUsers(query));
    const pending = pendingPages.get(key) ?? getUsersPage(query.page - 1, PAGE_SIZE, query.filters);
    pendingPages.set(key, pending);
    loading.value = true;
    error.value = false;
    try {
      const response = await pending;
      if (request === lastRequest) {
        result.value = response;
        return response;
      }
    } catch {
      if (request === lastRequest) {
        error.value = true;
      }
    } finally {
      if (pendingPages.get(key) === pending) {
        pendingPages.delete(key);
      }
      if (request === lastRequest) {
        loading.value = false;
      }
    }
  }

  return { users, pagination, loading, error, loadPage, invalidatePendingPages };
}
