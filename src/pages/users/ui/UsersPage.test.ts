// @vitest-environment happy-dom

import { ApolloClient, ApolloLink, InMemoryCache, Observable } from "@apollo/client/core";
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { parse } from "graphql";
import { createPinia } from "pinia";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter, RouterView } from "vue-router";
import type { Component } from "vue";
import { useUserStore } from "@/entities/user";
import type { Role } from "@/shared/api";
import UserRow from "./UserRow.vue";
import UsersPage from "./UsersPage.vue";

const { query, mutate } = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn() }));

vi.mock("@/shared/api", () => ({
  apolloClient: { query, mutate },
  graphql: (source: string) => source,
}));

enableAutoUnmount(afterEach);

afterEach(() => {
  vi.useRealTimers();
  query.mockReset();
  mutate.mockReset();
});

function response(page: number, role: Role = "USER") {
  return {
    data: {
      getAllProfiles: {
        items: [
          {
            id: "1",
            lastName: "Петров",
            firstName: "Иван",
            patronymic: "Иванович",
            email: "student@example.test",
            profileRole: role,
          },
        ],
        pagination: {
          totalCount: 21,
          totalPages: 2,
          hasPrevious: page === 1,
          hasNext: page === 0,
        },
      },
    },
  };
}

function currentProfile() {
  return { data: { getProfile: response(0).data.getAllProfiles.items[0] } };
}

function emptyResponse(totalCount: number, totalPages: number) {
  return { data: { getAllProfiles: { items: [], pagination: { totalCount, totalPages } } } };
}

async function openUsers(path = "/users", adminId = "admin") {
  const pinia = createPinia();
  const userStore = useUserStore(pinia);
  userStore.user = {
    id: adminId,
    role: "ADMIN",
    email: "admin@example.test",
    firstName: "Ирина",
    lastName: "Орлова",
    patronymic: null,
  };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/users", component: UsersPage },
      { path: "/users/:id", name: "user", component: { render: () => null } },
    ],
  });
  await router.push(path);
  const wrapper = mount(RouterView, {
    attachTo: document.body,
    global: { plugins: [pinia, router] },
  });
  return { router, wrapper, userStore };
}

async function openDeletion(wrapper: Awaited<ReturnType<typeof openUsers>>["wrapper"]) {
  await flushPromises();
  await wrapper.get('button[aria-haspopup="menu"]').trigger("click");
  await wrapper.get('[role="menuitem"]').trigger("click");
  return wrapper.get("dialog");
}

async function openRoleChange(wrapper: Awaited<ReturnType<typeof openUsers>>["wrapper"]) {
  await flushPromises();
  await wrapper.get("select").setValue("AUTHOR");
  return wrapper.get("dialog");
}
describe("UsersPage", () => {
  it("applies text and roles together using one debounce and resets the page", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    query.mockResolvedValueOnce(response(1)).mockResolvedValueOnce(response(0));
    const { router, wrapper } = await openUsers("/users?page=2");
    const [lastName, firstName, patronymic, email] = wrapper.findAll("input[type=text]");
    const [, author, admin] = wrapper.findAll("input[type=checkbox]");

    await lastName.setValue("  Петров ");
    await vi.advanceTimersByTimeAsync(200);
    await firstName.setValue("Иван");
    await patronymic.setValue("  ");
    await email.setValue("@example.test");
    await author.setValue(true);
    await admin.setValue(true);
    await vi.advanceTimersByTimeAsync(299);
    expect(query).toHaveBeenCalledTimes(1);
    expect(router.currentRoute.value.query).toEqual({ page: "2" });

    await vi.advanceTimersByTimeAsync(1);
    await flushPromises();

    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          request: {
            pagination: { page: 0, pageSize: 20 },
            filter: {
              lastName: "Петров",
              firstName: "Иван",
              email: "@example.test",
              profileRole: ["AUTHOR", "ADMIN"],
            },
          },
        },
      }),
    );
    expect(router.currentRoute.value.query).toEqual({
      lastName: "Петров",
      firstName: "Иван",
      email: "@example.test",
      role: ["AUTHOR", "ADMIN"],
    });
  });

  it("restores filters and pages on opening a link, paging, reset and browser back", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    query.mockImplementation(({ variables }) =>
      Promise.resolve(response(variables.request.pagination.page)),
    );
    const { router, wrapper } = await openUsers("/users?email=example.test&role=ADMIN&page=2");
    const email = wrapper.get<HTMLInputElement>("input[inputmode=email]");
    const admin = wrapper.findAll<HTMLInputElement>("input[type=checkbox]")[2];
    function button(label: string) {
      return wrapper.findAll("button").find((item) => item.text() === label)!;
    }

    await flushPromises();
    expect(email.element.value).toBe("example.test");
    expect(admin.element.checked).toBe(true);
    expect(wrapper.text()).toContain("Страница 2 из 2");
    expect(wrapper.text()).toContain("Найдено 21");
    expect(wrapper.text()).toContain("Петров Иван Иванович");
    expect(wrapper.text()).toContain("student@example.test");
    expect(wrapper.text()).toContain("Студент");
    expect(button("Вперёд").attributes("disabled")).toBeDefined();

    await button("Назад").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ email: "example.test", role: ["ADMIN"] });
    expect(wrapper.text()).toContain("Страница 1 из 2");

    await button("Сбросить фильтры").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({});
    expect(email.element.value).toBe("");
    expect(admin.element.checked).toBe(false);

    await email.setValue("черновик");
    router.back();
    await flushPromises();
    await vi.advanceTimersByTimeAsync(300);
    expect(email.element.value).toBe("example.test");
    expect(admin.element.checked).toBe(true);
    expect(query).toHaveBeenCalledTimes(4);

    await button("Вперёд").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.page).toBe("2");
    expect(wrapper.text()).toContain("Страница 2 из 2");
    expect(query).toHaveBeenCalledTimes(5);
  });

  it("skips a new request for equivalent query parameters", async () => {
    query.mockResolvedValue(response(0));
    const { router } = await openUsers("/users?role=ADMIN&role=AUTHOR&email=example.test");
    await router.push("/users?email=%20example.test%20&role=AUTHOR&role=ADMIN&page=01");
    await flushPromises();

    expect(query).toHaveBeenCalledTimes(1);
  });

  it("ignores malformed URL parameters while preserving a known role", async () => {
    query.mockResolvedValueOnce(response(0));
    const { wrapper } = await openUsers(
      "/users?page=1e2&lastName=A&lastName=B&role=UNKNOWN&role=ADMIN",
    );
    await flushPromises();

    expect(wrapper.findAll<HTMLInputElement>("input[type=text]")[0].element.value).toBe("");
    expect(
      wrapper.findAll<HTMLInputElement>("input[type=checkbox]").map((role) => role.element.checked),
    ).toEqual([false, false, true]);
    expect(query).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        variables: {
          request: { pagination: { page: 0, pageSize: 20 }, filter: { profileRole: ["ADMIN"] } },
        },
      }),
    );
  });

  it("replaces an out-of-range page with the last page and keeps all filters", async () => {
    const lastPage = response(2);
    lastPage.data.getAllProfiles.pagination = {
      totalCount: 45,
      totalPages: 3,
      hasPrevious: true,
      hasNext: false,
    };
    query.mockResolvedValueOnce(emptyResponse(45, 3)).mockResolvedValueOnce(lastPage);
    const { router, wrapper } = await openUsers("/users?email=example.test&role=AUTHOR&page=99");
    const replace = vi.spyOn(router, "replace");
    await flushPromises();

    expect(replace).toHaveBeenCalledOnce();
    expect(router.currentRoute.value.query).toEqual({
      email: "example.test",
      role: ["AUTHOR"],
      page: "3",
    });
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls.map(([options]) => options.variables.request.pagination.page)).toEqual([
      98, 2,
    ]);
    expect(wrapper.text()).toContain("Страница 3 из 3");
    expect(wrapper.text()).not.toContain("Никого не нашли");
  });

  it("does not interrupt navigation while the destination component is loading", async () => {
    let finishUsers!: () => void;
    query.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishUsers = () => resolve(emptyResponse(21, 2));
        }),
    );
    const { router } = await openUsers("/users?page=99");
    let finishTasks!: () => void;
    router.addRoute({
      path: "/tasks",
      component: () =>
        new Promise<Component>((resolve) => {
          finishTasks = () => resolve({ render: () => null });
        }),
    });

    const transition = router.push("/tasks");
    await flushPromises();
    finishUsers();
    await flushPromises();
    finishTasks();
    await transition;

    expect(router.currentRoute.value.fullPath).toBe("/tasks");
    expect(query).toHaveBeenCalledOnce();
  });

  it.each(["before", "after"] as const)(
    "applies the page correction when navigation starts %s the correction and is aborted",
    async (when) => {
      let finishUsers!: () => void;
      query
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              finishUsers = () => resolve(emptyResponse(21, 2));
            }),
        )
        .mockResolvedValueOnce(response(1));
      const { router, wrapper } = await openUsers("/users?email=example.test&page=99");
      router.addRoute({ path: "/tasks", component: { render: () => null } });
      let abortTransition!: () => void;
      let allowFirstCorrection: (() => void) | undefined;
      router.beforeEach((to) => {
        if (to.path === "/tasks") {
          return new Promise<false>((resolve) => {
            abortTransition = () => resolve(false);
          });
        }
        if (when === "after" && to.query.page === "2" && allowFirstCorrection === undefined) {
          return new Promise<void>((resolve) => {
            allowFirstCorrection = resolve;
          });
        }
      });

      if (when === "after") {
        finishUsers();
        await flushPromises();
        expect(allowFirstCorrection).toBeDefined();
      }
      const transition = router.push("/tasks");
      await flushPromises();
      if (when === "before") {
        finishUsers();
      } else {
        allowFirstCorrection?.();
      }
      await flushPromises();
      const pageDuringTransition = router.currentRoute.value.query.page;
      abortTransition();
      await transition;
      await flushPromises();

      expect(pageDuringTransition).toBe("99");
      expect(router.currentRoute.value.query).toEqual({ email: "example.test", page: "2" });
      expect(wrapper.text()).toContain("Страница 2 из 2");
      expect(query).toHaveBeenCalledTimes(2);
    },
  );

  it("keeps an empty search result without redirecting when there are no pages", async () => {
    query.mockResolvedValueOnce(emptyResponse(0, 0));
    const { router, wrapper } = await openUsers("/users?email=example.test&page=99");
    await flushPromises();

    expect(router.currentRoute.value.query.page).toBe("99");
    expect(query).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain("Никого не нашли");
    expect(wrapper.find('nav[aria-label="Страницы пользователей"]').exists()).toBe(false);
  });

  it.each([
    { action: "clear the field", page: 2 },
    { action: "reset all filters", page: 1 },
  ])("opens page $page when the user chooses to $action", async ({ action, page }) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let finishLoad!: () => void;
    query
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishLoad = () => resolve(emptyResponse(21, 2));
          }),
      )
      .mockResolvedValueOnce(response(page - 1));
    const { router, wrapper } = await openUsers("/users?page=99");
    const email = wrapper.get<HTMLInputElement>("input[inputmode=email]");

    await email.setValue("draft@example.test");
    finishLoad();
    await flushPromises();
    expect(router.currentRoute.value.query.page).toBe("99");
    expect(wrapper.text()).not.toContain("Страница 99 из 2");
    expect(wrapper.text()).not.toContain("Никого не нашли");
    expect(query).toHaveBeenCalledOnce();

    if (action === "clear the field") {
      await email.setValue("");
    } else {
      await wrapper
        .findAll("button")
        .find((button) => button.text() === "Сбросить фильтры")!
        .trigger("click");
    }
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual(page === 1 ? {} : { page: "2" });
    expect(wrapper.text()).toContain("Страница " + page + " из 2");
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("keeps a filter entered while an automatic page replacement is pending", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let finishLoad!: () => void;
    query
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishLoad = () => resolve(emptyResponse(21, 2));
          }),
      )
      .mockResolvedValueOnce(response(1))
      .mockResolvedValueOnce(response(0));
    const { router, wrapper } = await openUsers("/users?page=99");
    let allowReplacement!: () => void;
    router.beforeEach((to) => {
      if (to.query.page === "2") {
        return new Promise<void>((resolve) => {
          allowReplacement = resolve;
        });
      }
    });

    finishLoad();
    await flushPromises();
    const email = wrapper.get<HTMLInputElement>("input[inputmode=email]");
    await email.setValue("draft@example.test");
    allowReplacement();
    await flushPromises();
    expect(router.currentRoute.value.query.page).toBe("2");
    expect(email.element.value).toBe("draft@example.test");

    await vi.advanceTimersByTimeAsync(300);
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ email: "draft@example.test" });
    expect(query).toHaveBeenCalledTimes(3);
  });

  it("renders a single table row with complete long name and email values", async () => {
    const page = response(0);
    const profile = page.data.getAllProfiles.items[0];
    profile.lastName = "ДлиннаяФамилия".repeat(12);
    profile.email = "long-address".repeat(18) + "@example.test";
    query.mockResolvedValueOnce(page);
    const { wrapper } = await openUsers();
    await flushPromises();

    const table = wrapper.get('table[aria-label="Список пользователей"]');
    expect(table.findAll("thead th").map((cell) => cell.text())).toEqual([
      "ФИО",
      "Почта",
      "Роль",
      "Действия",
    ]);
    expect(table.findAll("tbody tr")).toHaveLength(1);
    const cells = table.findAll("tbody td");
    expect(cells[0].text()).toContain(profile.lastName + " Иван Иванович");
    expect(cells[1].text()).toBe(profile.email);
  });

  it("keeps the newest URL results when an old request finishes last", async () => {
    let resolveOlder!: (page: ReturnType<typeof response>) => void;
    const older = new Promise<ReturnType<typeof response>>((resolve) => {
      resolveOlder = resolve;
    });
    const currentPage = response(0);
    currentPage.data.getAllProfiles.items[0].email = "current@example.test";
    query.mockReturnValueOnce(older).mockResolvedValueOnce(currentPage);
    const { router, wrapper } = await openUsers("/users?email=old");

    await router.push("/users?email=current");
    await flushPromises();
    resolveOlder(response(0));
    await flushPromises();

    expect(wrapper.text()).toContain("current@example.test");
    expect(wrapper.text()).not.toContain("student@example.test");
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("reuses a pending request when returning to the same filters without deleting", async () => {
    const sentFilters: string[] = [];
    const finishQueries: { email: string; finish: () => void }[] = [];
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        (operation) =>
          new Observable((observer) => {
            const email = operation.variables.request.filter.email;
            sentFilters.push(email);
            const finish = () => {
              const page = response(0);
              page.data.getAllProfiles.items[0].email = email;
              observer.next(page);
              observer.complete();
            };
            finishQueries.push({ email, finish });
          }),
      ),
    });
    query.mockImplementation((options) =>
      client.query({ ...options, query: parse(options.query) }),
    );
    const { router, wrapper } = await openUsers("/users?email=a@example.test");
    await router.push("/users?email=b@example.test");
    router.back();
    await flushPromises();

    finishQueries
      .filter(({ email }) => email === "a@example.test")
      .forEach(({ finish }) => finish());
    await flushPromises();
    expect(wrapper.text()).toContain("a@example.test");

    finishQueries
      .filter(({ email }) => email === "b@example.test")
      .forEach(({ finish }) => finish());
    await flushPromises();
    expect(sentFilters).toEqual(["a@example.test", "b@example.test"]);
    expect(wrapper.text()).toContain("a@example.test");
    expect(wrapper.text()).not.toContain("b@example.test");
  });

  it("shows loading, failure, retry and an empty result", async () => {
    query.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({
      data: {
        getAllProfiles: {
          items: [],
          pagination: { totalCount: 0, totalPages: 0, hasPrevious: false, hasNext: false },
        },
      },
    });
    const { wrapper } = await openUsers("/users?firstName=Иван");

    expect(wrapper.findAll(".users__skeleton")).toHaveLength(6);
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toBe("Не удалось загрузить пользователей.");
    await wrapper
      .findAll("button")
      .find((item) => item.text() === "Повторить")!
      .trigger("click");
    await flushPromises();

    expect(wrapper.text()).toContain("Никого не нашли");
    expect(wrapper.text()).toContain("Найдено 0");
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0]).toEqual(query.mock.calls[1]);
  });
});

describe("administrative user actions", () => {
  it("requests fresh data when returning to a list with a pre-deletion query still in flight", async () => {
    let finishOldQuery!: () => void;
    let removed = false;
    const sentFilters: string[] = [];
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        (operation) =>
          new Observable((observer) => {
            const email = operation.variables.request.filter.email;
            sentFilters.push(email);
            if (email === "example.test" && !removed) {
              finishOldQuery = () => {
                observer.next(response(0));
                observer.complete();
              };
              return;
            }
            observer.next(removed ? emptyResponse(0, 0) : response(0));
            observer.complete();
          }),
      ),
    });
    query.mockImplementation((options) =>
      client.query({ ...options, query: parse(options.query) }),
    );
    mutate.mockImplementation(async () => {
      removed = true;
      return { data: { deleteProfile: "1" } };
    });
    const { router, wrapper } = await openUsers("/users?email=example.test");
    await router.push("/users?email=student");
    const dialog = await openDeletion(wrapper);
    await dialog.get("form").trigger("submit");
    await flushPromises();

    router.back();
    await flushPromises();
    expect(wrapper.text()).toContain("Никого не нашли");
    finishOldQuery();
    await flushPromises();

    expect(router.currentRoute.value.query.email).toBe("example.test");
    expect(sentFilters).toEqual(["example.test", "student", "student", "example.test"]);
    expect(mutate).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain("Никого не нашли");
    expect(wrapper.text()).not.toContain("student@example.test");
  });

  it("preserves the pending filter and its debounce when a post-deletion refresh empties the page", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let finishRefresh!: () => void;
    query
      .mockResolvedValueOnce(response(1))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishRefresh = () => resolve(emptyResponse(20, 1));
          }),
      )
      .mockResolvedValueOnce(response(0));
    mutate.mockResolvedValueOnce({ data: { deleteProfile: "1" } });
    const { router, wrapper } = await openUsers("/users?role=USER&page=2");
    const dialog = await openDeletion(wrapper);
    await dialog.get("form").trigger("submit");
    await flushPromises();

    const email = wrapper.get<HTMLInputElement>("input[inputmode=email]");
    await email.setValue("new@example.test");
    await vi.advanceTimersByTimeAsync(100);
    finishRefresh();
    await flushPromises();
    await vi.advanceTimersByTimeAsync(199);
    expect(email.element.value).toBe("new@example.test");
    expect(router.currentRoute.value.query.page).toBe("2");
    expect(query).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1);
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({
      email: "new@example.test",
      role: ["USER"],
    });
    expect(query).toHaveBeenCalledTimes(3);
    expect(query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: {
          request: {
            pagination: { page: 0, pageSize: 20 },
            filter: { email: "new@example.test", profileRole: ["USER"] },
          },
        },
      }),
    );
  });

  it.each(["button", "cancel"])(
    "closes the native dialog before unmounting on %s",
    async (event) => {
      query.mockResolvedValueOnce(response(0));
      const { wrapper } = await openUsers();
      const dialog = await openDeletion(wrapper);
      const close = dialog.element.close.bind(dialog.element);
      const closeSpy = vi.spyOn(dialog.element, "close").mockImplementation(() => {
        expect(dialog.element.isConnected).toBe(true);
        expect(dialog.element.open).toBe(true);
        close();
      });

      if (event === "button") {
        await dialog.get("button[autofocus]").trigger("click");
      } else {
        await dialog.trigger("cancel");
      }

      expect(closeSpy).toHaveBeenCalledOnce();
      expect(wrapper.find("dialog").exists()).toBe(false);
      expect(mutate).not.toHaveBeenCalled();
    },
  );

  it("closes the native dialog before unmounting and focuses the heading after deletion", async () => {
    query.mockResolvedValueOnce(response(0)).mockResolvedValueOnce(emptyResponse(0, 0));
    mutate.mockResolvedValueOnce({ data: { deleteProfile: "1" } });
    const { wrapper } = await openUsers();
    const dialog = await openDeletion(wrapper);
    const close = dialog.element.close.bind(dialog.element);
    const closeSpy = vi.spyOn(dialog.element, "close").mockImplementation(() => {
      expect(dialog.element.isConnected).toBe(true);
      expect(dialog.element.open).toBe(true);
      close();
    });

    await dialog.get("form").trigger("submit");
    await flushPromises();

    expect(closeSpy).toHaveBeenCalledOnce();
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.get("h1").element);
  });

  it.each([true, false])(
    "focuses after a pending navigation only if the transition is aborted (%s)",
    async (abort) => {
      query.mockResolvedValueOnce(response(0)).mockResolvedValueOnce(emptyResponse(0, 0));
      let finishDeletion!: () => void;
      mutate.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishDeletion = () => resolve({ data: { deleteProfile: "1" } });
          }),
      );
      const { router, wrapper } = await openUsers();
      let finishTasks!: () => void;
      router.addRoute({
        path: "/tasks",
        component: () =>
          new Promise<Component>((resolve) => {
            finishTasks = () => resolve({ render: () => null });
          }),
      });
      if (abort) {
        router.beforeResolve((to) => to.path !== "/tasks");
      }
      const dialog = await openDeletion(wrapper);
      const headingFocus = vi.spyOn(wrapper.get<HTMLHeadingElement>("h1").element, "focus");
      await dialog.get("form").trigger("submit");
      const transition = router.push("/tasks");
      await flushPromises();
      finishDeletion();
      await flushPromises();
      expect(headingFocus).not.toHaveBeenCalled();
      finishTasks();
      await transition;
      await flushPromises();

      expect(router.currentRoute.value.path).toBe(abort ? "/users" : "/tasks");
      expect(headingFocus).toHaveBeenCalledTimes(abort ? 1 : 0);
    },
  );

  it("confirms the identity, blocks duplicate mutations and refreshes the same slice", async () => {
    const refreshed = response(1);
    refreshed.data.getAllProfiles.items[0].id = "2";
    refreshed.data.getAllProfiles.items[0].email = "another@example.test";
    query.mockResolvedValueOnce(response(1)).mockResolvedValueOnce(refreshed);
    let succeed!: () => void;
    mutate.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          succeed = () => resolve({ data: { deleteProfile: "1" } });
        }),
    );
    const { router, wrapper } = await openUsers("/users?email=example.test&page=2");
    const firstDialog = await openDeletion(wrapper);
    expect(firstDialog.text()).toContain("Петров Иван Иванович");
    expect(firstDialog.text()).toContain("student@example.test");
    expect(firstDialog.text()).toContain(
      "Решения пользователя сохранятся. Отменить удаление аккаунта нельзя",
    );
    await firstDialog.get("button[autofocus]").trigger("click");
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(mutate).not.toHaveBeenCalled();

    const dialog = await openDeletion(wrapper);
    await dialog.get("form").trigger("submit");
    await dialog.get("form").trigger("submit");
    expect(mutate).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        variables: { id: "1" },
        mutation: expect.stringContaining("deleteProfile"),
      }),
    );
    expect(dialog.get('button[type="submit"]').attributes("disabled")).toBeDefined();
    const close = vi.spyOn(dialog.element, "close");
    await dialog.trigger("cancel");
    expect(close).not.toHaveBeenCalled();
    expect(dialog.element.open).toBe(true);

    succeed();
    await flushPromises();
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(wrapper.text()).toContain("Аккаунт удалён");
    expect(wrapper.text()).toContain("another@example.test");
    expect(wrapper.text()).not.toContain("student@example.test");
    expect(router.currentRoute.value.query).toEqual({ email: "example.test", page: "2" });
    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith(
      expect.objectContaining({
        variables: query.mock.calls[0][0].variables,
        context: { queryDeduplication: false },
      }),
    );
  });

  it("retries a failed refresh and moves to the previous page when the deleted row was the last", async () => {
    query
      .mockResolvedValueOnce(response(1))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({
        data: { getAllProfiles: { items: [], pagination: { totalCount: 20, totalPages: 1 } } },
      })
      .mockResolvedValueOnce(response(0));
    mutate.mockResolvedValueOnce({ data: { deleteProfile: "1" } });
    const { router, wrapper } = await openUsers("/users?role=USER&page=2");
    const dialog = await openDeletion(wrapper);

    await dialog.get("form").trigger("submit");
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain("Не удалось загрузить пользователей");
    expect(wrapper.text()).toContain("Аккаунт удалён");
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Повторить")!
      .trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ role: ["USER"] });
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledTimes(4);
    expect(query.mock.calls.map(([options]) => options.variables.request.pagination.page)).toEqual([
      1, 1, 1, 0,
    ]);
    expect(
      query.mock.calls.slice(1).map(([options]) => options.context.queryDeduplication),
    ).toEqual([false, false, false]);
    expect(wrapper.text()).toContain("Аккаунт удалён");
  });

  it("keeps the confirmation open after a mutation error and allows a retry", async () => {
    query.mockResolvedValue(response(0));
    mutate
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ data: { deleteProfile: "1" } });
    const { wrapper } = await openUsers();
    const dialog = await openDeletion(wrapper);

    await dialog.get("form").trigger("submit");
    await flushPromises();
    expect(dialog.get('[role="alert"]').text()).toContain("Не удалось удалить аккаунт");
    expect(query).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).not.toContain("Аккаунт удалён");
    await dialog.get("form").trigger("submit");
    await flushPromises();
    expect(mutate).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain("Аккаунт удалён");
  });

  it("blocks both actions for the current administrator", async () => {
    query.mockResolvedValue(response(0));
    const { wrapper } = await openUsers("/users", "1");
    await flushPromises();
    await wrapper.get('button[aria-haspopup="menu"]').trigger("click");
    const item = wrapper.get('[role="menuitem"]');
    expect(item.attributes("aria-disabled")).toBe("true");
    expect(item.text()).toContain("Свой аккаунт удалить нельзя");
    await item.trigger("click");

    expect(wrapper.get("select").attributes("disabled")).toBeDefined();
    expect(wrapper.text()).toContain("Свою роль изменить нельзя");
    wrapper.getComponent(UserRow).vm.$emit("roleChange", "AUTHOR");
    wrapper.getComponent(UserRow).vm.$emit("delete");
    await flushPromises();
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(mutate).not.toHaveBeenCalled();
  });

  it("rechecks the current administrator at submission time", async () => {
    query.mockResolvedValue(response(0));
    const { wrapper, userStore } = await openUsers();
    const dialog = await openDeletion(wrapper);
    userStore.user = null;
    await dialog.get("form").trigger("submit");
    expect(mutate).not.toHaveBeenCalled();
  });

  it("keeps the existing role and does not send requests after cancellation", async () => {
    query.mockResolvedValueOnce(response(0));
    const { wrapper } = await openUsers();
    const dialog = await openRoleChange(wrapper);
    expect(wrapper.get("select").attributes("disabled")).toBeUndefined();
    expect(wrapper.text()).not.toContain("Скоро");
    expect(dialog.text()).toContain("Назначить роль «Автор»");
    expect(dialog.get('button[type="submit"]').attributes("disabled")).toBeUndefined();

    await dialog.get("button[autofocus]").trigger("click");

    expect(dialog.element.open).toBe(false);
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(wrapper.get("select").element.value).toBe("USER");
    expect(query).toHaveBeenCalledOnce();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("does not ask for confirmation or send requests for the current role", async () => {
    query.mockResolvedValueOnce(response(0));
    const { wrapper } = await openUsers();
    await flushPromises();

    await wrapper.get("select").setValue("USER");

    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(query).toHaveBeenCalledOnce();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("confirms the new role once, refreshes the list and restores focus", async () => {
    let finishProfile!: () => void;
    let finishMutation!: () => void;
    query
      .mockResolvedValueOnce(response(0))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishProfile = () => resolve(currentProfile());
          }),
      )
      .mockResolvedValueOnce(response(0, "AUTHOR"));
    mutate.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishMutation = () => resolve({ data: { updateProfile: { id: "1" } } });
        }),
    );
    const { wrapper } = await openUsers();
    const dialog = await openRoleChange(wrapper);
    const form = dialog.get("form");
    expect(dialog.text()).toContain("Петров Иван Иванович");
    expect(dialog.text()).toContain("Назначить роль «Автор»");
    expect(query).toHaveBeenCalledOnce();
    expect(mutate).not.toHaveBeenCalled();

    await form.trigger("submit");
    await form.trigger("submit");
    expect(query).toHaveBeenCalledTimes(2);
    expect(mutate).not.toHaveBeenCalled();
    expect(dialog.get('button[type="submit"]').attributes("disabled")).toBeDefined();
    finishProfile();
    await flushPromises();
    await form.trigger("submit");
    expect(mutate).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ mutation: expect.stringContaining("updateProfile") }),
    );

    const close = dialog.element.close.bind(dialog.element);
    const closeSpy = vi.spyOn(dialog.element, "close").mockImplementation(() => {
      expect(dialog.element.isConnected).toBe(true);
      close();
    });
    finishMutation();
    await flushPromises();

    expect(closeSpy).toHaveBeenCalledOnce();
    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.get("h1").element);
    expect(wrapper.text()).toContain("Роль изменена");
    expect(wrapper.get("select").element.value).toBe("AUTHOR");
    expect(query).toHaveBeenCalledTimes(3);
    expect(query.mock.calls[2]).toEqual(query.mock.calls[0]);
  });

  it.each(["profile", "mutation"])("allows a retry after a %s request fails", async (failure) => {
    query.mockResolvedValueOnce(response(0));
    if (failure === "profile") {
      query.mockRejectedValueOnce(new Error("offline"));
    } else {
      query.mockResolvedValueOnce(currentProfile());
      mutate.mockRejectedValueOnce(new Error("offline"));
    }
    query.mockResolvedValueOnce(currentProfile()).mockResolvedValueOnce(response(0, "AUTHOR"));
    mutate.mockResolvedValueOnce({ data: { updateProfile: { id: "1" } } });
    const { wrapper } = await openUsers();
    const dialog = await openRoleChange(wrapper);

    await dialog.get("form").trigger("submit");
    await flushPromises();
    expect(dialog.element.open).toBe(true);
    expect(dialog.get('[role="alert"]').text()).toBe(
      "Не удалось изменить роль. Попробуйте ещё раз.",
    );
    expect(dialog.get('button[type="submit"]').attributes("disabled")).toBeUndefined();
    expect(wrapper.text()).not.toContain("Роль изменена");
    expect(query).toHaveBeenCalledTimes(2);
    expect(mutate).toHaveBeenCalledTimes(failure === "profile" ? 0 : 1);

    await dialog.get("form").trigger("submit");
    await flushPromises();

    expect(wrapper.find("dialog").exists()).toBe(false);
    expect(wrapper.text()).toContain("Роль изменена");
    expect(query).toHaveBeenCalledTimes(4);
    expect(query.mock.calls[2]).toEqual(query.mock.calls[1]);
    expect(mutate).toHaveBeenCalledTimes(failure === "profile" ? 1 : 2);
  });

  it("removes the user from the active role filter and corrects the empty page", async () => {
    const remaining = response(0);
    remaining.data.getAllProfiles.items[0].id = "2";
    remaining.data.getAllProfiles.items[0].email = "remaining@example.test";
    remaining.data.getAllProfiles.pagination = {
      totalCount: 20,
      totalPages: 1,
      hasPrevious: false,
      hasNext: false,
    };
    query
      .mockResolvedValueOnce(response(1))
      .mockResolvedValueOnce(currentProfile())
      .mockResolvedValueOnce(emptyResponse(20, 1))
      .mockResolvedValueOnce(remaining);
    mutate.mockResolvedValueOnce({ data: { updateProfile: { id: "1" } } });
    const { router, wrapper } = await openUsers("/users?role=USER&page=2");
    const dialog = await openRoleChange(wrapper);

    await dialog.get("form").trigger("submit");
    await flushPromises();

    expect(router.currentRoute.value.query).toEqual({ role: ["USER"] });
    expect(wrapper.text()).toContain("Страница 1 из 1");
    expect(wrapper.text()).toContain("remaining@example.test");
    expect(wrapper.text()).not.toContain("student@example.test");
    expect(query).toHaveBeenCalledTimes(4);
    expect(query.mock.calls[2][0].variables).toEqual(query.mock.calls[0][0].variables);
    expect(query.mock.calls[3][0].variables).toEqual({
      request: { pagination: { page: 0, pageSize: 20 }, filter: { profileRole: ["USER"] } },
    });
  });

  it("keeps a filter draft while refreshing a page emptied by a role change", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let finishRefresh!: () => void;
    query
      .mockResolvedValueOnce(response(1))
      .mockResolvedValueOnce(currentProfile())
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishRefresh = () => resolve(emptyResponse(20, 1));
          }),
      )
      .mockResolvedValueOnce(emptyResponse(0, 0));
    mutate.mockResolvedValueOnce({ data: { updateProfile: { id: "1" } } });
    const { router, wrapper } = await openUsers("/users?role=USER&page=2");
    const dialog = await openRoleChange(wrapper);
    await dialog.get("form").trigger("submit");
    await flushPromises();

    const email = wrapper.get<HTMLInputElement>("input[inputmode=email]");
    await email.setValue("draft@example.test");
    finishRefresh();
    await flushPromises();
    await vi.advanceTimersByTimeAsync(299);
    expect(email.element.value).toBe("draft@example.test");
    expect(router.currentRoute.value.query.page).toBe("2");
    expect(query).toHaveBeenCalledTimes(3);

    await vi.advanceTimersByTimeAsync(1);
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({
      email: "draft@example.test",
      role: ["USER"],
    });
    expect(query).toHaveBeenCalledTimes(4);
  });

  it("does not interrupt navigation when the role change empties the page", async () => {
    let finishRefresh!: () => void;
    query
      .mockResolvedValueOnce(response(1))
      .mockResolvedValueOnce(currentProfile())
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishRefresh = () => resolve(emptyResponse(20, 1));
          }),
      );
    mutate.mockResolvedValueOnce({ data: { updateProfile: { id: "1" } } });
    const { router, wrapper } = await openUsers("/users?role=USER&page=2");
    let finishTasks!: () => void;
    router.addRoute({
      path: "/tasks",
      component: () =>
        new Promise<Component>((resolve) => {
          finishTasks = () => resolve({ render: () => null });
        }),
    });
    const dialog = await openRoleChange(wrapper);
    await dialog.get("form").trigger("submit");
    await flushPromises();
    const transition = router.push("/tasks");
    await flushPromises();

    finishRefresh();
    await flushPromises();
    finishTasks();
    await transition;

    expect(router.currentRoute.value.fullPath).toBe("/tasks");
    expect(query).toHaveBeenCalledTimes(3);
  });

  it("does not replace the page while query navigation is pending", async () => {
    let finishRefresh!: () => void;
    query
      .mockResolvedValueOnce(response(1))
      .mockResolvedValueOnce(currentProfile())
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishRefresh = () => resolve(emptyResponse(20, 1));
          }),
      )
      .mockResolvedValueOnce(response(0, "AUTHOR"));
    mutate.mockResolvedValueOnce({ data: { updateProfile: { id: "1" } } });
    const { router, wrapper } = await openUsers("/users?role=USER&page=2");
    let allowNavigation!: () => void;
    router.beforeEach((to) => {
      if (to.query.role === "AUTHOR") {
        return new Promise<void>((resolve) => {
          allowNavigation = resolve;
        });
      }
    });
    const dialog = await openRoleChange(wrapper);
    await dialog.get("form").trigger("submit");
    await flushPromises();
    const transition = router.push("/users?role=AUTHOR");
    await flushPromises();

    finishRefresh();
    await flushPromises();
    allowNavigation();
    await transition;
    await flushPromises();

    expect(router.currentRoute.value.query).toEqual({ role: "AUTHOR" });
    expect(wrapper.get("select").element.value).toBe("AUTHOR");
    expect(query).toHaveBeenCalledTimes(4);
  });

  it("uses fresh list data after a role change when revisiting a pending filter", async () => {
    let finishOldQuery!: () => void;
    let role: Role = "USER";
    const sentFilters: string[] = [];
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        (operation) =>
          new Observable((observer) => {
            if (operation.operationName === "GetProfile") {
              observer.next(currentProfile());
            } else if (operation.operationName === "UpdateProfile") {
              role = operation.variables.profile.profileRole;
              observer.next({ data: { updateProfile: { id: "1" } } });
            } else {
              const email = operation.variables.request.filter.email;
              sentFilters.push(email);
              if (email === "example.test" && role === "USER") {
                finishOldQuery = () => {
                  observer.next(response(0));
                  observer.complete();
                };
                return;
              }
              observer.next(response(0, role));
            }
            observer.complete();
          }),
      ),
    });
    query.mockImplementation((options) =>
      client.query({ ...options, query: parse(options.query) }),
    );
    mutate.mockImplementation((options) =>
      client.mutate({ ...options, mutation: parse(options.mutation) }),
    );
    const { router, wrapper } = await openUsers("/users?email=example.test");
    await router.push("/users?email=student");
    const dialog = await openRoleChange(wrapper);
    await dialog.get("form").trigger("submit");
    await flushPromises();
    expect(wrapper.get("select").element.value).toBe("AUTHOR");

    router.back();
    await flushPromises();
    expect(router.currentRoute.value.query.email).toBe("example.test");
    expect(wrapper.get("select").element.value).toBe("AUTHOR");
    finishOldQuery();
    await flushPromises();

    expect(sentFilters).toEqual(["example.test", "student", "student", "example.test"]);
    expect(mutate).toHaveBeenCalledOnce();
    expect(wrapper.get("select").element.value).toBe("AUTHOR");
  });
});
