// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApolloClient, ApolloLink, InMemoryCache, Observable } from "@apollo/client/core";
import { DefaultApolloClient } from "@vue/apollo-composable";
import { enableAutoUnmount, flushPromises, mount, RouterLinkStub } from "@vue/test-utils";
import { createPinia } from "pinia";
import { h } from "vue";
import { createMemoryHistory, createRouter, RouterView, type Router } from "vue-router";
import { addVertex } from "@/entities/graph";
import { useUserStore } from "@/entities/user";
import { apolloClient, type Role } from "@/shared/api";
import { GraphEditor } from "@/widgets/graph-editor";
import { editableTask } from "../model/editDraft";
import { createTaskDraft } from "../model/taskDraft";
import { browserStorage, saveDraft } from "../lib/savedDraft";
import TaskConstructorPage from "./TaskConstructorPage.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
});

function constructorRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/",
        alias: "/constructor",
        name: "constructor",
        meta: { roles: ["AUTHOR", "ADMIN"] },
        component: TaskConstructorPage,
      },
    ],
  });
}

function mountPage(client?: ApolloClient, router: Router = constructorRouter(), role?: Role) {
  const pinia = createPinia();
  if (role !== undefined) {
    useUserStore(pinia).user = {
      id: "author-1",
      email: "author@example.test",
      role: role,
      firstName: "Артём",
      lastName: "Автор",
      patronymic: null,
    };
  }
  return mount(TaskConstructorPage, {
    attachTo: document.body,
    global: {
      plugins: [pinia, router],
      provide: client === undefined ? {} : { [DefaultApolloClient]: client },
      stubs: { RouterLink: RouterLinkStub },
    },
  });
}

function tabTitles(wrapper: ReturnType<typeof mount>): string[] {
  const titles: string[] = [];
  for (const tab of wrapper.findAll('[role="tab"]')) {
    titles.push(tab.text());
  }
  return titles;
}

function libraryGraph() {
  return {
    id: "library-1",
    name: "Граф из каталога",
    isDirect: true,
    vertexCount: 2,
    edgeCount: 0,
    author: { id: "author-1", firstName: "Артём", lastName: "Автор" },
    vertexList: [
      { id: 1, weight: 0, label: "A", xCoordinate: 0, yCoordinate: 0, color: "GRAY" },
      { id: 2, weight: 0, label: "B", xCoordinate: 150, yCoordinate: 0, color: "GRAY" },
    ],
    edgeList: [],
  };
}

function pluginCatalogClient() {
  return new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      () =>
        new Observable((observer) => {
          observer.next({
            data: {
              getAllPlugins: {
                __typename: "GetAllPluginsResponse",
                items: [
                  {
                    __typename: "Plugin",
                    id: "connected",
                    name: "Граф связный",
                    description: "Граф должен быть связным",
                    category: "Свойства",
                    pluginType: "GRAPH_PROPERTY",
                    graphType: "UNDIRECT",
                    isValid: true,
                  },
                  {
                    __typename: "Plugin",
                    id: "complete",
                    name: "Граф полный",
                    description: "Каждая вершина соединена с остальными",
                    category: "Свойства",
                    pluginType: "GRAPH_PROPERTY",
                    graphType: "UNDIRECT",
                    isValid: true,
                  },
                ],
                pagination: { __typename: "PaginationResponse", hasNext: false },
              },
            },
          });
          observer.complete();
        }),
    ),
  });
}

function createDataTransfer(): DataTransfer {
  const values = new Map<string, string>();
  const types: string[] = [];
  return {
    effectAllowed: "all",
    dropEffect: "none",
    types,
    setData(type: string, value: string) {
      values.set(type, value);
      if (!types.includes(type)) {
        types.push(type);
      }
    },
    getData(type: string) {
      return values.get(type) ?? "";
    },
    clearData(type?: string) {
      if (type === undefined) {
        values.clear();
        types.splice(0);
      } else {
        values.delete(type);
        const index = types.indexOf(type);
        if (index !== -1) {
          types.splice(index, 1);
        }
      }
    },
    setDragImage() {},
    files: [] as unknown as FileList,
    items: [] as unknown as DataTransferItemList,
  } as DataTransfer;
}

function dispatchDragEvent(
  element: Element,
  type: string,
  dataTransfer: DataTransfer,
  clientY = 0,
) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, {
    dataTransfer: { value: dataTransfer },
    clientY: { value: clientY },
  });
  element.dispatchEvent(event);
}

describe("library in the task constructor", () => {
  it("imports the link, opens the graph tab and keeps unrelated query parameters", async () => {
    vi.spyOn(apolloClient, "query").mockResolvedValue({
      data: { getGraphById: libraryGraph() },
      loading: false,
      networkStatus: 7,
    });
    const router = constructorRouter();
    await router.push("/constructor?graph=library-1&source=library#editor");
    const wrapper = mountPage(undefined, router, "AUTHOR");
    await flushPromises();

    expect(wrapper.get("#constructor-tab-graph").attributes("aria-selected")).toBe("true");
    expect(wrapper.getComponent(GraphEditor).props("graph").vertices).toHaveLength(2);
    expect(router.currentRoute.value.fullPath).toBe("/constructor?source=library#editor");
  });

  it("asks before replacing a populated draft and keeps it on cancellation", async () => {
    const draft = createTaskDraft();
    draft.graph = addVertex(draft.graph, 20, 30);
    saveDraft(browserStorage(), draft);
    vi.spyOn(apolloClient, "query").mockResolvedValue({
      data: { getGraphById: libraryGraph() },
      loading: false,
      networkStatus: 7,
    });
    const router = constructorRouter();
    await router.push("/constructor?graph=library-1");
    const wrapper = mountPage(undefined, router, "ADMIN");
    await flushPromises();

    const confirmation = wrapper.get('[aria-label="Замена графа"]');
    expect(confirmation.text()).toContain("Заменить граф в черновике?");
    await confirmation.get("button:last-child").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.graph).toBeUndefined();
    await wrapper.get('input[type="checkbox"]').setValue(true);
    await wrapper.get("#constructor-tab-graph").trigger("click");
    expect(wrapper.getComponent(GraphEditor).props("graph").vertices).toHaveLength(1);
  });

  it("inserts a card through the editor and restores the draft graph with Ctrl+Z", async () => {
    const draft = createTaskDraft();
    draft.hasGraph = true;
    draft.graph = addVertex(draft.graph, 20, 30);
    saveDraft(browserStorage(), draft);
    const query = vi.spyOn(apolloClient, "query").mockResolvedValue({
      data: { getAllGraphs: { items: [libraryGraph()], pagination: { hasNext: false } } },
      loading: false,
      networkStatus: 7,
    });
    const router = constructorRouter();
    await router.push("/constructor");
    const wrapper = mountPage(undefined, router, "AUTHOR");
    await wrapper.get("#constructor-tab-graph").trigger("click");
    const toggle = wrapper.findAll("button").find((button) => button.text() === "Из библиотеки");
    await toggle?.trigger("click");
    await flushPromises();
    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          request: {
            pagination: { page: 0, pageSize: 24 },
            filter: {
              isNamed: true,
              name: undefined,
              authorId: undefined,
              vertexCount: undefined,
              isDirect: undefined,
            },
          },
        },
      }),
    );
    await wrapper.get("button.library-card").trigger("click");
    expect(wrapper.getComponent(GraphEditor).props("graph").vertices).toHaveLength(2);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyZ", ctrlKey: true }));
    await flushPromises();
    expect(wrapper.getComponent(GraphEditor).props("graph").vertices).toHaveLength(1);
  });
});

describe("task constructor page", () => {
  it("adds the graph tab when the graph is given", async () => {
    const wrapper = mountPage();
    expect(tabTitles(wrapper)).toEqual(["Основное", "Условия (0 проверок)", "Что увидит студент"]);
    await wrapper.find('input[type="checkbox"]').setValue(true);
    expect(tabTitles(wrapper)).toEqual([
      "Основное",
      "Граф",
      "Условия (0 проверок)",
      "Что увидит студент",
    ]);
    await wrapper.findAll('[role="tab"]')[1].trigger("click");
    expect(wrapper.find(".graph-editor").exists()).toBe(true);
    expect(wrapper.find(".graph-rules").text()).not.toContain("Вид графа");
  });

  it("makes the given graph directed when the task asks for it", async () => {
    const wrapper = mountPage();
    await wrapper.find('input[type="checkbox"]').setValue(true);
    await wrapper.find('input[value="directed"]').setValue(true);
    await wrapper.findAll('[role="tab"]')[1].trigger("click");
    const summary = wrapper.find(".graph-properties__type").text();
    expect(summary).toContain("ориентированный");
    expect(summary).not.toContain("неориентированный");
  });

  it("shows what is ready", async () => {
    const wrapper = mountPage();
    const readiness = () => wrapper.find(".constructor__readiness").text();
    expect(readiness()).toContain("Введите название задачи");
    expect(readiness()).toContain("Осталось заполнить: 4.");
    await wrapper.find("input").setValue("Дерево");
    expect(readiness()).not.toContain("Введите название задачи");
    expect(readiness()).toContain("Осталось заполнить: 3.");
  });

  it("lists what is missing instead of creating an unfinished task", async () => {
    const wrapper = mountPage();
    await wrapper.get("#constructor-tab-student").trigger("click");
    await wrapper.find(".constructor__save").trigger("click");
    const notice = wrapper.find(".constructor__notice").text();
    expect(notice).toContain("Чтобы создать задачу, осталось:");
    expect(notice).toContain("Введите название задачи");
    expect(wrapper.find(".constructor__readiness").exists()).toBe(true);
    await wrapper.find("input").setValue("Дерево");
    expect(wrapper.find(".constructor__notice").text()).not.toContain("Введите название задачи");
  });

  it("asks to sign in before creating", async () => {
    const draft = createTaskDraft();
    draft.conditions.push({
      id: "connected-condition",
      pluginId: "connected",
      pluginName: "Граф связный",
      pluginType: "GRAPH_PROPERTY",
      sign: "",
      value: "Выполняется",
      mistakeText: "Граф должен быть связным",
    });
    saveDraft(browserStorage(), draft);
    const wrapper = mountPage();
    const inputs = wrapper.findAll("input");
    await inputs[0].setValue("Дерево");
    await inputs[1].setValue("Деревья");
    await wrapper.find("textarea").setValue("Нарисуйте дерево");
    await wrapper.find(".constructor__save").trigger("click");
    expect(wrapper.find(".constructor__notice").text()).toContain("только после входа");
    expect(wrapper.findComponent(RouterLinkStub).props("to")).toEqual({
      name: "sign-in",
      query: { redirect: "/constructor" },
    });
  });

  it("loads the catalog on demand, retries and warns about incompatible conditions", async () => {
    let requests = 0;
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        () =>
          new Observable((observer) => {
            requests += 1;
            if (requests === 1) {
              observer.error(new Error("Каталог недоступен"));
              return;
            }
            observer.next({
              data: {
                getAllPlugins: {
                  __typename: "GetAllPluginsResponse",
                  items: [
                    {
                      __typename: "Plugin",
                      id: "connected",
                      name: "Граф связный",
                      description: "Граф должен быть связным",
                      category: "Свойства",
                      pluginType: "GRAPH_PROPERTY",
                      graphType: "UNDIRECT",
                      isValid: true,
                    },
                  ],
                  pagination: { __typename: "PaginationResponse", hasNext: false },
                },
              },
            });
            observer.complete();
          }),
      ),
    });
    const wrapper = mountPage(client);
    try {
      expect(requests).toBe(0);
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      await flushPromises();
      expect(wrapper.get('[role="alert"]').text()).toContain("Каталог недоступен");
      await wrapper.get('[role="alert"] + button').trigger("click");
      await flushPromises();
      await wrapper.get('button[aria-label="Добавить: Граф связный"]').trigger("click");
      expect(wrapper.get("legend").text()).toBe("1. Граф связный");

      await wrapper.get("#constructor-tab-main").trigger("click");
      expect(wrapper.get(".constructor__readiness").text()).toContain("Проверки: 1");
      await wrapper.get('input[value="directed"]').setValue(true);
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      expect(wrapper.text()).toContain("Проверка 1 не подходит для такого вида графа");
      expect(wrapper.get("legend").text()).toBe("1. Граф связный");
      expect(wrapper.find('button[aria-label="Добавить: Граф связный"]').exists()).toBe(false);
      expect(requests).toBe(2);
    } finally {
      wrapper.unmount();
      client.stop();
    }
  });

  it("shows only the check names to the student, like the real task page", async () => {
    const draft = createTaskDraft();
    draft.description = "Раскрасьте граф";
    draft.conditions = [
      {
        id: "colors-condition",
        pluginId: "colors",
        pluginName: "Число цветов",
        pluginType: "GRAPH_CHARACTERISTIC",
        sign: "<",
        value: "4",
        mistakeText: "Слишком много цветов",
      },
      {
        id: "coloring-condition",
        pluginId: "coloring",
        pluginName: "Правильная раскраска",
        pluginType: "GRAPH_PROPERTY",
        sign: "",
        value: "Выполняется",
        mistakeText: "Проверьте соседние вершины",
      },
    ];
    saveDraft(browserStorage(), draft);
    const wrapper = mountPage();
    await wrapper.get("#constructor-tab-student").trigger("click");
    const checks = wrapper.findAll(".constructor__task .task-condition__check");
    expect(checks.map((item) => item.text().replace(/\s+/g, " "))).toEqual([
      "1 Число цветов",
      "2 Правильная раскраска",
    ]);
    expect(wrapper.find(".constructor__task").text()).not.toContain("< 4");
    expect(wrapper.find(".constructor__task").text()).not.toContain("Выполняется");
    expect(wrapper.text()).not.toContain("Слишком много цветов");
    expect(wrapper.text()).not.toContain("Проверьте соседние вершины");
  });

  it("lets the author try the task with the student rules", async () => {
    const wrapper = mountPage();
    await wrapper.find('input[type="checkbox"]').setValue(true);
    await wrapper.findAll('[role="tab"]')[1].trigger("click");
    const ruleBoxes = wrapper.findAll('.graph-rules input[type="checkbox"]');
    await ruleBoxes[0].setValue(false);
    await ruleBoxes[1].setValue(false);
    await wrapper.findAll('[role="tab"]')[3].trigger("click");
    expect(wrapper.find(".constructor__trial-bar").exists()).toBe(true);
    expect(wrapper.findAll(".graph-toolbar__button[aria-pressed]").length).toBe(2);
    const hints = wrapper.find(".constructor__task .task-condition__hints").text();
    expect(hints).toContain("нельзя добавлять");
    expect(hints).toContain("копии графа задачи");
    expect(wrapper.find(".constructor__task").text()).toContain("Граф пока пустой");
    expect(wrapper.find(".constructor__answer").text()).toContain("Ваше решение");
  });

  it("has no switch for showing only the first mistake", () => {
    const wrapper = mountPage();
    expect(wrapper.text()).not.toContain("первую ошибку");
  });

  it("lets the student pick the kind when the graph is drawn from scratch", async () => {
    const wrapper = mountPage();
    await wrapper.findAll('[role="tab"]')[2].trigger("click");
    expect(wrapper.find(".constructor__task").text()).toContain("Граф студент рисует сам.");
    expect(wrapper.find(".constructor__task").text()).not.toContain("Граф задачи");
    expect(wrapper.find(".constructor__answer").text()).toContain("Ориентированный граф");
  });

  it("keeps the draft after the page is opened again", async () => {
    const first = mountPage();
    await first.find("input").setValue("Дерево");
    first.unmount();
    const second = mountPage();
    expect((second.find("input").element as HTMLInputElement).value).toBe("Дерево");
    expect(second.find(".constructor__title").text()).toBe("Дерево");
  });

  it("clears the draft only after confirmation", async () => {
    const wrapper = mountPage();
    await wrapper.find("input").setValue("Дерево");
    const clearButton = wrapper.findAll(".constructor__actions button")[0];
    await clearButton.trigger("click");
    expect(wrapper.find(".constructor__confirm").exists()).toBe(true);
    await wrapper.findAll(".constructor__actions button")[1].trigger("click");
    expect((wrapper.find("input").element as HTMLInputElement).value).toBe("Дерево");
    await wrapper.findAll(".constructor__actions button")[0].trigger("click");
    await wrapper.findAll(".constructor__actions button")[0].trigger("click");
    expect((wrapper.find("input").element as HTMLInputElement).value).toBe("");
    expect(wrapper.find(".constructor__title").text()).toBe("Новая задача");
  });

  it("puts a template graph into the editor", async () => {
    const wrapper = mountPage();
    await wrapper.find('input[type="checkbox"]').setValue(true);
    await wrapper.get("#constructor-tab-graph").trigger("click");
    await wrapper.get('button[title="Вставить: Полный граф"]').trigger("click");
    expect(wrapper.get(".constructor__toast").text()).toContain("«Полный граф» готов");
    await wrapper.get("#constructor-tab-main").trigger("click");
    expect(wrapper.get(".constructor__readiness").text()).toContain("Граф: 5 вершин, 10 рёбер");
  });

  it("jumps to the field from the readiness list", async () => {
    const wrapper = mountPage();
    const items = wrapper.findAll(".constructor__readiness-item");
    await items[1].trigger("click");
    await flushPromises();
    const category = wrapper.findAll("input")[1].element;
    expect(document.activeElement).toBe(category);
  });

  it("fills the category from a suggestion", async () => {
    const wrapper = mountPage();
    const idea = wrapper.findAll(".constructor__idea")[0];
    await idea.trigger("click");
    expect((wrapper.findAll("input")[1].element as HTMLInputElement).value).toBe("Деревья");
  });

  it("brings the cleared draft back", async () => {
    const wrapper = mountPage();
    await wrapper.find("input").setValue("Дерево");
    await wrapper.findAll(".constructor__actions button")[0].trigger("click");
    await wrapper.findAll(".constructor__actions button")[0].trigger("click");
    expect(wrapper.find(".constructor__title").text()).toBe("Новая задача");
    await wrapper.get(".constructor__toast-action").trigger("click");
    expect(wrapper.find(".constructor__title").text()).toBe("Дерево");
  });

  it("jokes about a famous problem in the task text", async () => {
    const wrapper = mountPage();
    await wrapper.find("input").setValue("Мосты Кёнигсберга");
    expect(wrapper.get(".constructor__toast").text()).toContain("Эйлер");
  });

  it("answers Ctrl+S with a joke", async () => {
    const wrapper = mountPage();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyS", key: "s", ctrlKey: true }));
    await flushPromises();
    expect(wrapper.get(".constructor__toast").text()).toContain("сохраняется сам");
  });

  it("inserts a plugin from the catalog at the drop position", async () => {
    const client = pluginCatalogClient();
    const wrapper = mountPage(client);
    try {
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      await flushPromises();
      await wrapper.get('button[aria-label="Добавить: Граф полный"]').trigger("click");
      const plugin = wrapper.get(".picker__plugin");
      const dataTransfer = createDataTransfer();
      const conditionsWrapper = wrapper.get(".conditions-wrapper");
      const firstCondition = wrapper.get(".condition");
      vi.spyOn(firstCondition.element, "getBoundingClientRect").mockReturnValue({
        top: 0,
        bottom: 100,
        left: 0,
        right: 200,
        width: 200,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
      dispatchDragEvent(plugin.element, "dragstart", dataTransfer);
      dispatchDragEvent(conditionsWrapper.element, "dragover", dataTransfer, 25);
      await flushPromises();
      expect(wrapper.get(".constructor__checklist").classes()).toContain(
        "constructor__checklist--drag-over",
      );
      dispatchDragEvent(conditionsWrapper.element, "drop", dataTransfer, 25);
      dispatchDragEvent(plugin.element, "dragend", dataTransfer);
      await flushPromises();
      const conditions = wrapper.findAll(".condition");
      expect(conditions).toHaveLength(2);
      expect(conditions[1].get("legend").text()).toContain("Граф полный");
      expect(conditionsWrapper.classes()).not.toContain("conditions-wrapper--drag-over");
    } finally {
      wrapper.unmount();
      client.stop();
    }
  });

  it("changes the order of conditions by dragging them", async () => {
    const client = pluginCatalogClient();
    const wrapper = mountPage(client);
    try {
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      await flushPromises();
      await wrapper.get('button[aria-label="Добавить: Граф связный"]').trigger("click");
      await wrapper.get('button[aria-label="Добавить: Граф полный"]').trigger("click");
      const conditions = wrapper.findAll(".condition");
      expect(conditions).toHaveLength(2);
      expect(conditions[0].get("legend").text()).toContain("Граф связный");
      expect(conditions[1].get("legend").text()).toContain("Граф полный");
      const dataTransfer = createDataTransfer();
      const firstHandle = wrapper.findAll(".condition__drag-handle")[0];
      dispatchDragEvent(firstHandle.element, "dragstart", dataTransfer);
      const secondCondition = wrapper.findAll(".condition")[1];
      vi.spyOn(secondCondition.element, "getBoundingClientRect").mockReturnValue({
        top: 0,
        bottom: 100,
        left: 0,
        right: 200,
        width: 200,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
      dispatchDragEvent(secondCondition.element, "drop", dataTransfer, 75);
      await flushPromises();
      const reordered = wrapper.findAll(".condition");
      expect(reordered[0].get("legend").text()).toContain("Граф полный");
      expect(reordered[1].get("legend").text()).toContain("Граф связный");
    } finally {
      wrapper.unmount();
      client.stop();
    }
  });

  it("moves a condition up by dragging it", async () => {
    const client = pluginCatalogClient();
    const wrapper = mountPage(client);
    try {
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      await flushPromises();
      await wrapper.get('button[aria-label="Добавить: Граф связный"]').trigger("click");
      await wrapper.get('button[aria-label="Добавить: Граф полный"]').trigger("click");
      const dataTransfer = createDataTransfer();
      const secondHandle = wrapper.findAll(".condition__drag-handle")[1];
      dispatchDragEvent(secondHandle.element, "dragstart", dataTransfer);
      const firstCondition = wrapper.findAll(".condition")[0];
      vi.spyOn(firstCondition.element, "getBoundingClientRect").mockReturnValue({
        top: 0,
        bottom: 100,
        left: 0,
        right: 200,
        width: 200,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
      dispatchDragEvent(firstCondition.element, "drop", dataTransfer, 25);
      await flushPromises();
      const reordered = wrapper.findAll(".condition");
      expect(reordered[0].get("legend").text()).toContain("Граф полный");
      expect(reordered[1].get("legend").text()).toContain("Граф связный");
    } finally {
      wrapper.unmount();
      client.stop();
    }
  });

  it("shows the insertion line when dragging a condition", async () => {
    const client = pluginCatalogClient();
    const wrapper = mountPage(client);
    try {
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      await flushPromises();
      await wrapper.get('button[aria-label="Добавить: Граф связный"]').trigger("click");
      await wrapper.get('button[aria-label="Добавить: Граф полный"]').trigger("click");
      const conditions = wrapper.findAll(".condition");
      const dataTransfer = createDataTransfer();
      vi.spyOn(conditions[1].element, "getBoundingClientRect").mockReturnValue({
        top: 0,
        bottom: 100,
        left: 0,
        right: 200,
        width: 200,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
      const firstHandle = wrapper.findAll(".condition__drag-handle")[0];
      dispatchDragEvent(firstHandle.element, "dragstart", dataTransfer);
      dispatchDragEvent(conditions[1].element, "dragover", dataTransfer, 25);
      await flushPromises();
      expect(wrapper.findAll(".condition")[1].classes()).toContain("condition--drop-before");
      expect(wrapper.get(".constructor__checklist").classes()).toContain(
        "constructor__checklist--drag-over",
      );
      dispatchDragEvent(firstHandle.element, "dragend", dataTransfer);
      await flushPromises();
      expect(wrapper.findAll(".condition")[1].classes()).not.toContain("condition--drop-before");
    } finally {
      wrapper.unmount();
      client.stop();
    }
  });

  it("scrolls the conditions panel when dragging a condition near its edge", async () => {
    const client = pluginCatalogClient();
    const wrapper = mountPage(client);
    try {
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      await flushPromises();
      await wrapper.get('button[aria-label="Добавить: Граф связный"]').trigger("click");
      await wrapper.get('button[aria-label="Добавить: Граф полный"]').trigger("click");
      const panel = wrapper.get(".constructor__panel--form");
      const panelElement = panel.element as HTMLElement;
      vi.spyOn(panelElement, "getBoundingClientRect").mockReturnValue({
        top: 0,
        bottom: 500,
        left: 0,
        right: 800,
        width: 800,
        height: 500,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
      Object.defineProperty(panelElement, "scrollHeight", {
        configurable: true,
        value: 1000,
      });
      Object.defineProperty(panelElement, "clientHeight", {
        configurable: true,
        value: 500,
      });
      const originalGetComputedStyle = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
        if (element === panelElement) {
          return {
            overflowY: "auto",
          } as CSSStyleDeclaration;
        }
        return originalGetComputedStyle(element);
      });
      panelElement.scrollTop = 100;
      const firstHandle = wrapper.findAll(".condition__drag-handle")[0];
      const dataTransfer = createDataTransfer();
      dispatchDragEvent(firstHandle.element, "dragstart", dataTransfer);
      const secondCondition = wrapper.findAll(".condition")[1];
      dispatchDragEvent(secondCondition.element, "dragover", dataTransfer, 490);
      expect(panelElement.scrollTop).toBe(120);
    } finally {
      wrapper.unmount();
      client.stop();
    }
  });

  it("scrolls the conditions panel when dragging a plugin from the catalog near its edge", async () => {
    const client = pluginCatalogClient();
    const wrapper = mountPage(client);
    try {
      await wrapper.get("#constructor-tab-conditions").trigger("click");
      await flushPromises();
      await wrapper.get('button[aria-label="Добавить: Граф связный"]').trigger("click");
      const panel = wrapper.get(".constructor__panel--form");
      const panelElement = panel.element as HTMLElement;
      vi.spyOn(panelElement, "getBoundingClientRect").mockReturnValue({
        top: 0,
        bottom: 500,
        left: 0,
        right: 800,
        width: 800,
        height: 500,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
      Object.defineProperty(panelElement, "scrollHeight", {
        configurable: true,
        value: 1000,
      });
      Object.defineProperty(panelElement, "clientHeight", {
        configurable: true,
        value: 500,
      });
      const originalGetComputedStyle = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
        if (element === panelElement) {
          return {
            overflowY: "auto",
          } as CSSStyleDeclaration;
        }
        return originalGetComputedStyle(element);
      });
      panelElement.scrollTop = 100;
      const plugin = wrapper.get(".picker__plugin");
      const dataTransfer = createDataTransfer();
      dispatchDragEvent(plugin.element, "dragstart", dataTransfer);
      const conditionsWrapper = wrapper.get(".conditions-wrapper");
      dispatchDragEvent(conditionsWrapper.element, "dragover", dataTransfer, 490);
      expect(panelElement.scrollTop).toBe(120);
      await flushPromises();
      expect(wrapper.get(".constructor__checklist").classes()).toContain(
        "constructor__checklist--drag-over",
      );
    } finally {
      wrapper.unmount();
      client.stop();
    }
  });
});

function treeTaskToEdit() {
  return editableTask({
    id: "t1",
    name: "Дерево",
    description: "Сделайте граф деревом",
    category: "Деревья",
    isPublic: true,
    isHiddenMistake: false,
    graphType: "UNDIRECT",
    rule: { isColor: true, isEdit: true, isMove: true, isDelete: true },
    graph: {
      id: "g1",
      isDirect: false,
      vertexList: [
        { id: 1, label: "A", weight: 0, xCoordinate: 0, yCoordinate: 0, color: "GRAY" },
        { id: 2, label: "B", weight: 0, xCoordinate: 150, yCoordinate: 0, color: "GRAY" },
      ],
      edgeList: [{ source: 1, target: 2, weight: 0, label: "", color: "GRAY" }],
    },
    conditions: [
      {
        plugin: { id: "tree", name: "Граф — дерево" },
        pluginType: "GRAPH_PROPERTY",
        value: "Выполняется",
        sign: "",
        mistakeText: "Это не дерево",
      },
    ],
  });
}

function savingClient() {
  return new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      () =>
        new Observable((observer) => {
          observer.next({
            data: { updateTaskGraph: { __typename: "TaskGraph", id: "t1", name: "Лес" } },
          });
          observer.complete();
        }),
    ),
  });
}

async function mountEditPage(client?: ApolloClient) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/tasks/:id/edit",
        name: "task-edit",
        meta: { roles: ["AUTHOR", "ADMIN"] },
        component: TaskConstructorPage,
        props: { editTask: treeTaskToEdit() },
      },
      {
        path: "/tasks/:id",
        name: "task",
        component: { render: () => h("p", "Страница задачи") },
      },
      {
        path: "/sign-in",
        name: "sign-in",
        component: { render: () => h("p", "Вход") },
      },
    ],
  });
  await router.push("/tasks/t1/edit");
  const pinia = createPinia();
  const userStore = useUserStore(pinia);
  userStore.user = {
    id: "author-1",
    email: "author@example.test",
    role: "AUTHOR",
    firstName: "Артём",
    lastName: "Автор",
    patronymic: null,
  };
  const wrapper = mount(RouterView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, router],
      provide: client === undefined ? {} : { [DefaultApolloClient]: client },
    },
  });
  await flushPromises();
  return { wrapper: wrapper, router: router, userStore: userStore };
}

function buttonWithText(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAll("button").find((item) => item.text() === text);
  if (button === undefined) {
    throw new Error("Нет кнопки «" + text + "»");
  }
  return button;
}

async function goToTask(router: Router) {
  await router.push({ name: "task", params: { id: "t1" } });
  await flushPromises();
}

describe("leaving an edited task", () => {
  it("leaves without asking when nothing changed", async () => {
    const { wrapper, router } = await mountEditPage();
    await wrapper.get("#constructor-tab-graph").trigger("click");
    await flushPromises();
    await goToTask(router);
    expect(router.currentRoute.value.name).toBe("task");
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
  });

  it("asks before leaving with changes and stays on «Остаться»", async () => {
    const { wrapper, router } = await mountEditPage();
    await wrapper.get('[data-field="name"] input').setValue("Лес");
    await goToTask(router);
    expect(router.currentRoute.value.name).toBe("task-edit");
    const dialog = wrapper.get('[role="alertdialog"]');
    expect(dialog.text()).toContain("Уйти без сохранения?");
    const stay = buttonWithText(wrapper, "Остаться");
    expect(document.activeElement).toBe(stay.element);
    await stay.trigger("click");
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
    expect(router.currentRoute.value.name).toBe("task-edit");
    expect(wrapper.get<HTMLInputElement>('[data-field="name"] input').element.value).toBe("Лес");
  });

  it("closes the question with Esc", async () => {
    const { wrapper, router } = await mountEditPage();
    await wrapper.get('[data-field="name"] input').setValue("Лес");
    await goToTask(router);
    await wrapper.get('[role="alertdialog"]').trigger("keydown", { key: "Escape" });
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
    expect(router.currentRoute.value.name).toBe("task-edit");
  });

  it("leaves on «Уйти»", async () => {
    const { wrapper, router } = await mountEditPage();
    await wrapper.get('[data-field="name"] input').setValue("Лес");
    await goToTask(router);
    await buttonWithText(wrapper, "Уйти").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("task");
  });

  it("lets the expired session go to sign in without asking", async () => {
    const { wrapper, router, userStore } = await mountEditPage();
    await wrapper.get('[data-field="name"] input').setValue("Лес");
    userStore.clearUser();
    await router.push({ name: "sign-in", query: { redirect: "/tasks/t1/edit" } });
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("sign-in");
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
  });

  it("asks the browser to confirm closing the tab only with changes", async () => {
    const { wrapper } = await mountEditPage();
    const untouched = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(untouched);
    expect(untouched.defaultPrevented).toBe(false);

    await wrapper.get('[data-field="name"] input').setValue("Лес");
    const changed = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(changed);
    expect(changed.defaultPrevented).toBe(true);
  });

  it("opens the task after saving without asking", async () => {
    const client = savingClient();
    const { wrapper, router } = await mountEditPage(client);
    try {
      await wrapper.get('[data-field="name"] input').setValue("Лес");
      await buttonWithText(wrapper, "Сохранить изменения").trigger("click");
      await flushPromises();
      expect(router.currentRoute.value.name).toBe("task");
      expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false);
    } finally {
      client.stop();
    }
  });
});
