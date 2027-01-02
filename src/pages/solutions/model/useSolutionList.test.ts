import { afterEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "@/shared/api";
import { GetMySolutionsQuery } from "../api/getSolutions";
import { PAGE_SIZE, useSolutionList } from "./useSolutionList";

const variables = { authorId: "u1", isCorrect: null, page: 0, pageSize: PAGE_SIZE };

function solutionsData(ids: string[]) {
  return {
    getAllTaskSolutions: {
      __typename: "SolutionsResponse" as const,
      items: ids.map((id) => ({
        __typename: "SolutionImplementation" as const,
        id,
        isCorrect: true,
        task: {
          __typename: "TaskImplementation" as const,
          id: "t" + id,
          name: "Задача " + id,
          category: "Деревья",
        },
      })),
      pagination: { __typename: "Pagination" as const, hasNext: false, totalCount: ids.length },
    },
  };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await apolloClient.clearStore();
});

describe("useSolutionList", () => {
  it("shows cached solutions at once and then the fresh ones", async () => {
    apolloClient.writeQuery({ query: GetMySolutionsQuery, variables, data: solutionsData(["s1"]) });
    let answer: (data: ReturnType<typeof solutionsData>) => void = () => undefined;
    const pending = new Promise((resolve) => {
      answer = (data) => resolve({ data });
    });
    vi.spyOn(apolloClient, "query").mockReturnValue(pending as never);

    const list = useSolutionList();
    const loading = list.load("u1");

    expect(list.solutions.value.map((item) => item.id)).toEqual(["s1"]);
    expect(list.loading.value).toBe(true);

    answer(solutionsData(["s2", "s1"]));
    await loading;

    expect(list.solutions.value.map((item) => item.id)).toEqual(["s2", "s1"]);
    expect(list.loading.value).toBe(false);
  });
});
