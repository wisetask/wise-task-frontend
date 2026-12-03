import { computed, onScopeDispose, ref, shallowRef } from "vue";
import { getUsersPage } from "../api/profiles";

const PAGE_SIZE = 20;

export function useUsersList() {
  const result = shallowRef<Awaited<ReturnType<typeof getUsersPage>> | null>(null);
  const users = computed(() => result.value?.items ?? []);
  const pagination = computed(() => result.value?.pagination ?? null);
  const loading = ref(false);
  const error = ref(false);
  let requestedPage = 1;
  let lastRequest = 0;

  onScopeDispose(() => {
    lastRequest += 1;
  });

  async function loadPage(page = requestedPage) {
    requestedPage = page;
    const request = ++lastRequest;
    loading.value = true;
    error.value = false;
    try {
      const response = await getUsersPage(page - 1, PAGE_SIZE);
      if (request === lastRequest) {
        result.value = response;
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
