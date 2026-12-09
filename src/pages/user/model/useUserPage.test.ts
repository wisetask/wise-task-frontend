import { describe, expect, it, vi } from "vitest";
import { useUserPage } from "./useUserPage";

const query = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api")>();
  return { ...actual, apolloClient: { query: query } };
});

function profileResponse() {
  return {
    data: {
      getProfile: {
        email: "ira@example.test",
        firstName: "Ирина",
        lastName: "Орлова",
        patronymic: null,
        profileRole: "USER",
      },
    },
  };
}

function solutionsResponse(hasNext: boolean, ids: string[]) {
  const items = [];
  for (const id of ids) {
    items.push({
      id: id,
      isCorrect: id === "s2",
      task: { id: "t1", name: "Дерево", category: "Деревья" },
    });
  }
  return {
    data: {
      getAllTaskSolutions: { items: items, pagination: { hasNext: hasNext, totalCount: 3 } },
    },
  };
}

describe("useUserPage", () => {
  it("loads the profile and the first page of solutions", async () => {
    query.mockReset();
    query.mockResolvedValueOnce(profileResponse());
    query.mockResolvedValueOnce(solutionsResponse(true, ["s1", "s2"]));
    const page = useUserPage("u1");
    await page.load();
    expect(page.profile.value?.lastName).toBe("Орлова");
    expect(page.groups.value.length).toBe(1);
    expect(page.groups.value[0].attempts.length).toBe(2);
    expect(page.solved.value).toBe(1);
    expect(page.hasMore.value).toBe(true);
    expect(query.mock.calls[1][0].variables).toEqual({ authorId: "u1", page: 0, pageSize: 50 });
  });

  it("adds the next page to the same task", async () => {
    query.mockReset();
    query.mockResolvedValueOnce(profileResponse());
    query.mockResolvedValueOnce(solutionsResponse(true, ["s1", "s2"]));
    query.mockResolvedValueOnce(solutionsResponse(false, ["s3"]));
    const page = useUserPage("u1");
    await page.load();
    await page.loadMore();
    expect(page.groups.value[0].attempts.length).toBe(3);
    expect(page.hasMore.value).toBe(false);
    expect(query.mock.calls[2][0].variables.page).toBe(1);
  });

  it("keeps the error when the profile cannot be loaded", async () => {
    query.mockReset();
    query.mockRejectedValueOnce(new Error("boom"));
    const page = useUserPage("u1");
    await page.load();
    expect(page.error.value).toBeInstanceOf(Error);
    expect(page.profile.value).toBeNull();
  });
});
