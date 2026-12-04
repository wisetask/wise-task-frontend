// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { createPinia } from "pinia";
import { createMemoryHistory, createRouter } from "vue-router";
import { useUserStore } from "@/entities/user";
import { apolloClient } from "@/shared/api";
import GraphLibraryPage from "./GraphLibraryPage.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function result(id: string, hasNext: boolean) {
  return {
    data: {
      getAllGraphs: {
        items: [
          {
            id: id,
            name: "Цикл " + id,
            vertexCount: 0,
            edgeCount: 0,
            isDirect: false,
            author: null,
            vertexList: [],
            edgeList: [],
          },
        ],
        pagination: { hasNext: hasNext },
      },
    },
    loading: false,
    networkStatus: 7,
  };
}

describe("graph library catalog", () => {
  it("loads address filters, restores visible pages and debounces a new search", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const query = vi
      .spyOn(apolloClient, "query")
      .mockResolvedValueOnce(result("a", true))
      .mockResolvedValueOnce(result("b", true))
      .mockResolvedValueOnce(result("c", false))
      .mockResolvedValueOnce(result("d", false));
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/graphs", name: "graphs", component: GraphLibraryPage },
        {
          path: "/graphs/new",
          name: "graph-new",
          meta: { roles: ["AUTHOR", "ADMIN"] },
          component: GraphLibraryPage,
        },
        { path: "/graphs/:id", name: "graph", component: GraphLibraryPage },
      ],
    });
    const pinia = createPinia();
    useUserStore(pinia).user = {
      id: "student-1",
      role: "USER",
      email: "student@example.test",
      firstName: "Имя",
      lastName: "Фамилия",
      patronymic: null,
    };

    await router.push("/graphs?name=Цикл&mine=1&direction=undirected&vertices=3&pages=2");
    const wrapper = mount(GraphLibraryPage, { global: { plugins: [pinia, router] } });
    await flushPromises();

    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          request: {
            pagination: { page: 1, pageSize: 24 },
            filter: {
              isNamed: true,
              name: "Цикл",
              authorId: "student-1",
              isDirect: false,
              vertexCount: 3,
            },
          },
        },
      }),
    );
    expect(wrapper.findAll(".library-card")).toHaveLength(2);
    expect(wrapper.get(".library-card").attributes("href")).toBe("/graphs/a");
    expect(wrapper.text()).not.toContain("Создать граф");

    await wrapper.get(".library-catalog__more").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.pages).toBe("3");
    expect(wrapper.findAll(".library-card")).toHaveLength(3);
    expect(wrapper.find(".library-catalog__more").exists()).toBe(false);

    await wrapper.get('input[type="text"]').setValue("Дерево");
    await vi.advanceTimersByTimeAsync(349);
    expect(query).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1);
    await flushPromises();
    expect(query).toHaveBeenCalledTimes(4);
    expect(router.currentRoute.value.query.name).toBe("Дерево");
    expect(router.currentRoute.value.query.pages).toBeUndefined();
    expect(wrapper.findAll(".library-card")).toHaveLength(1);
  });
});
