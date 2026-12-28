import { parse } from "graphql";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "@/shared/api";
import { GetMyTaskMarksQuery } from "../api/getMyMarks";
import { MARKS_PAGE_SIZE, useTaskMarks } from "./useTaskMarks";

const solutionsListShape = parse(`
  query SolutionsListShape($authorId: String!, $isCorrect: Boolean, $page: Int!, $pageSize: Int!) {
    getAllTaskSolutions(
      request: {
        authorId: $authorId
        isCorrect: $isCorrect
        pagination: { page: $page, pageSize: $pageSize }
      }
    ) {
      items {
        __typename
        id
        isCorrect
        task {
          __typename
          id
          name
          category
        }
      }
      pagination {
        hasNext
        totalCount
      }
    }
  }
`);

function solution(id: string, taskId: string, isCorrect: boolean) {
  return {
    __typename: "SolutionImplementation" as const,
    id,
    isCorrect,
    task: {
      __typename: "TaskImplementation" as const,
      id: taskId,
      name: "Задача " + taskId,
      category: "Деревья",
    },
  };
}

function marksResponse(items: { id: string; taskId: string; isCorrect: boolean }[]) {
  return {
    data: {
      getAllTaskSolutions: {
        __typename: "SolutionsResponse",
        items: items.map(({ id, taskId, isCorrect }) => ({
          __typename: "SolutionImplementation",
          id,
          isCorrect,
          task: { __typename: "TaskImplementation", id: taskId },
        })),
        pagination: { __typename: "Pagination", hasNext: false },
      },
    },
  };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await apolloClient.clearStore();
});

describe("useTaskMarks", () => {
  it("shows marks from the cached «Решения» list at once and then refreshes them", async () => {
    apolloClient.writeQuery({
      query: solutionsListShape,
      variables: { authorId: "u1", isCorrect: null, page: 0, pageSize: MARKS_PAGE_SIZE },
      data: {
        getAllTaskSolutions: {
          __typename: "SolutionsResponse",
          items: [solution("s1", "t1", true), solution("s2", "t2", false)],
          pagination: { __typename: "Pagination", hasNext: false, totalCount: 2 },
        },
      },
    });
    let answer: (value: unknown) => void = () => undefined;
    const query = vi
      .spyOn(apolloClient, "query")
      .mockReturnValue(new Promise((resolve) => (answer = resolve)) as never);

    const { marks, load } = useTaskMarks();
    const loading = load("u1");

    expect(marks.value).toEqual({ t1: "solved", t2: "tried" });
    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({ query: GetMyTaskMarksQuery, fetchPolicy: "network-only" }),
    );

    answer(marksResponse([{ id: "s3", taskId: "t2", isCorrect: true }]));
    await loading;

    expect(marks.value).toEqual({ t2: "solved" });
  });

  it("keeps the cached marks when the refresh fails", async () => {
    apolloClient.writeQuery({
      query: GetMyTaskMarksQuery,
      variables: { authorId: "u1", page: 0, pageSize: MARKS_PAGE_SIZE },
      data: marksResponse([{ id: "s1", taskId: "t1", isCorrect: true }]).data as never,
    });
    vi.spyOn(apolloClient, "query").mockRejectedValue(new Error("offline"));

    const { marks, load } = useTaskMarks();
    await load("u1");

    expect(marks.value).toEqual({ t1: "solved" });
  });
});
