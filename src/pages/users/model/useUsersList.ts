import { computed, onScopeDispose, ref, shallowRef } from "vue";
import { getUsersPage } from "../api/profiles";
import { usersFromQuery, type UsersQuery } from "../lib/usersQuery";

const PAGE_SIZE = 20;

export function useUsersList() {
  const result = shallowRef<Awaited<ReturnType<typeof getUsersPage>> | null>(null);
  const users = computed(() => result.value?.items ?? []);
  const pagination = computed(() => result.value?.pagination ?? null);
  const loading = ref(false);
  const error = ref(false);
  let requestedQuery = usersFromQuery({});
  let lastRequest = 0;

  onScopeDispose(() => {
    lastRequest += 1;
  });

  async function loadPage(query: UsersQuery = requestedQuery, { queryDeduplication = true } = {}) {
    requestedQuery = query;
    const request = ++lastRequest;
    loading.value = true;
    error.value = false;
    try {
      const response = await getUsersPage(
        query.page - 1,
        PAGE_SIZE,
        query.filters,
        queryDeduplication,
      );
      if (request === lastRequest) {
        result.value = response;
        return response;
      }
    } catch {
      if (request === lastRequest) {
        error.value = true;
      }
    } finally {
      if (request === lastRequest) {
        loading.value = false;
      }
    }
  }

  return { users, pagination, loading, error, loadPage };
}
