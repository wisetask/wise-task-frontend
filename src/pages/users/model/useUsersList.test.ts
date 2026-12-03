import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";
import type { EffectScope } from "vue";
import { usersFromQuery } from "../lib/usersQuery";
import { useUsersList } from "./useUsersList";

const query = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", () => ({
  apolloClient: { query },
  graphql: (source: string) => source,
}));

let scope: EffectScope;

function usersPage(page: number) {
  return {
    data: {
      getAllProfiles: {
        items: [
          {
            id: String(page),
            email: "student@example.test",
            firstName: "Иван",
            lastName: "Петров",
            patronymic: null,
            profileRole: "USER",
          },
        ],
        pagination: {
          page,
          pageSize: 20,
          totalCount: 21,
          totalPages: 2,
          hasNext: page === 0,
          hasPrevious: page === 1,
        },
      },
    },
  };
}

function deferredPage() {
  let resolve!: (response: ReturnType<typeof usersPage>) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<ReturnType<typeof usersPage>>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  scope = effectScope();
});

afterEach(() => {
  scope.stop();
  query.mockReset();
});

describe("useUsersList", () => {
  it("requests zero-based pages of 20 and replaces the list and pagination", async () => {
    query.mockResolvedValueOnce(usersPage(0)).mockResolvedValueOnce(usersPage(1));
    const list = scope.run(useUsersList)!;

    await list.loadPage();

    expect(query).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        variables: { request: { pagination: { page: 0, pageSize: 20 } } },
      }),
    );
    expect(list.users.value.map((user) => user.id)).toEqual(["0"]);
    expect(list.pagination.value).toMatchObject({ totalCount: 21, hasNext: true });

    await list.loadPage(usersFromQuery({ page: "2" }));

    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: { request: { pagination: { page: 1, pageSize: 20 } } },
      }),
    );
    expect(list.users.value.map((user) => user.id)).toEqual(["1"]);
    expect(list.pagination.value).toMatchObject({ hasNext: false, hasPrevious: true });
  });

  it("shows a failure and retries the last requested page", async () => {
    query.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(usersPage(1));
    const list = scope.run(useUsersList)!;

    await list.loadPage(
      usersFromQuery({ page: "2", lastName: "  Петров ", role: ["AUTHOR", "ADMIN"] }),
    );
    expect(list.error.value).toBe(true);
    expect(list.loading.value).toBe(false);

    const retry = list.loadPage();
    expect(list.error.value).toBe(false);
    expect(list.loading.value).toBe(true);
    await retry;

    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        variables: {
          request: {
            pagination: { page: 1, pageSize: 20 },
            filter: { lastName: "Петров", profileRole: ["AUTHOR", "ADMIN"] },
          },
        },
      }),
    );
    expect(list.users.value.map((user) => user.id)).toEqual(["1"]);
    expect(list.loading.value).toBe(false);
  });

  it("ignores an older response after a newer page has loaded", async () => {
    const older = deferredPage();
    query.mockReturnValueOnce(older.promise).mockResolvedValueOnce(usersPage(1));
    const list = scope.run(useUsersList)!;

    const first = list.loadPage();
    await list.loadPage(usersFromQuery({ page: "2" }));
    older.resolve(usersPage(0));
    await first;

    expect(list.users.value.map((user) => user.id)).toEqual(["1"]);
    expect(list.pagination.value?.page).toBe(1);
  });

  it("ignores an older error while the latest request is loading", async () => {
    const older = deferredPage();
    const newer = deferredPage();
    query.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const list = scope.run(useUsersList)!;

    const first = list.loadPage();
    const second = list.loadPage(usersFromQuery({ page: "2" }));
    older.reject(new Error("stale"));
    await first;

    expect(list.error.value).toBe(false);
    expect(list.loading.value).toBe(true);

    newer.resolve(usersPage(1));
    await second;
    expect(list.loading.value).toBe(false);
  });
});
