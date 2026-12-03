// @vitest-environment happy-dom

import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import UsersPage from "./UsersPage.vue";

const query = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", () => ({
  apolloClient: { query },
  graphql: (source: string) => source,
}));

enableAutoUnmount(afterEach);

afterEach(() => {
  vi.useRealTimers();
  query.mockReset();
});

function response(page: number) {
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
            profileRole: "USER",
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

async function openUsers(path = "/users") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/users", component: UsersPage }],
  });
  await router.push(path);
  const wrapper = mount(UsersPage, { global: { plugins: [router] } });
  return { router, wrapper };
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
