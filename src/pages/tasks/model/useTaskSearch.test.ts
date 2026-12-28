// @vitest-environment happy-dom
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import type { TaskFilter } from "./taskList";
import { SEARCH_DELAY, useTaskSearch } from "./useTaskSearch";

async function mountSearch(path = "/tasks") {
  const page = { render: () => null };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/tasks", component: page }],
  });
  await router.push(path);
  const loading = ref(false);
  const search = vi.fn<(filter: TaskFilter) => void>();
  let api!: ReturnType<typeof useTaskSearch>;
  mount(
    {
      setup() {
        api = useTaskSearch(loading, search);
        return () => null;
      },
    },
    { global: { plugins: [router] } },
  );
  return { api, loading, router, search };
}

describe("useTaskSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts from the address", async () => {
    const { api } = await mountSearch("/tasks?q=мост&category=Пути");
    expect(api.filter.value).toEqual({ name: "мост", category: "Пути" });
    expect(api.activeCategory.value).toBe("Пути");
  });

  it("searches once after typing stops", async () => {
    const { api, router, search } = await mountSearch();
    api.filter.value.name = "м";
    await flushPromises();
    vi.advanceTimersByTime(SEARCH_DELAY - 1);
    api.filter.value.name = "мост";
    await flushPromises();
    vi.advanceTimersByTime(SEARCH_DELAY);
    await flushPromises();
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith({ name: "мост", category: "" });
    expect(router.currentRoute.value.query).toEqual({ q: "мост" });
  });

  it("does not search again when only spaces were added", async () => {
    const { api, search } = await mountSearch();
    api.filter.value.name = "  ";
    await flushPromises();
    vi.advanceTimersByTime(SEARCH_DELAY);
    expect(search).not.toHaveBeenCalled();
  });

  it("turns the same category off on the second click", async () => {
    const { api, search } = await mountSearch();
    api.pickCategory("Пути");
    api.pickCategory("Пути");
    expect(search.mock.calls.map(([filter]) => filter.category)).toEqual(["Пути", ""]);
  });

  it("is searching until loading ends", async () => {
    const { api, loading } = await mountSearch();
    api.runSearch();
    loading.value = true;
    await flushPromises();
    expect(api.searching.value).toBe(true);
    loading.value = false;
    await flushPromises();
    expect(api.searching.value).toBe(false);
  });
});
