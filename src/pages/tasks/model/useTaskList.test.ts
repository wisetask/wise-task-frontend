import { afterEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "@/shared/api";
import { GetTasksQuery } from "../api/getTasks";
import { PAGE_SIZE, useTaskList } from "./useTaskList";

const filter = { name: "", category: "" };
const variables = { page: 0, pageSize: PAGE_SIZE, name: null, category: null };

function tasksData(ids: string[], hasNext: boolean) {
  return {
    getAllTasks: {
      __typename: "TasksResponse" as const,
      items: ids.map((id) => ({
        __typename: "TaskGraph" as const,
        id,
        name: "Задача " + id,
        description: "",
        category: "Деревья",
        isPublic: true,
        author: { __typename: "Profile" as const, firstName: "Ира", lastName: "Орлова" },
        graph: {
          __typename: "Graph" as const,
          id: "g" + id,
          isDirect: false,
          vertexList: [],
          edgeList: [],
        },
      })),
      pagination: { __typename: "Pagination" as const, hasNext, totalCount: ids.length },
    },
  };
}

function waitForAnswer() {
  let answer: (data: ReturnType<typeof tasksData>) => void = () => undefined;
  const pending = new Promise((resolve) => {
    answer = (data) => resolve({ data });
  });
  vi.spyOn(apolloClient, "query").mockReturnValue(pending as never);
  return (data: ReturnType<typeof tasksData>) => answer(data);
}

afterEach(async () => {
  vi.restoreAllMocks();
  await apolloClient.clearStore();
});

describe("useTaskList", () => {
  it("shows the cached first page at once and keeps the list when the server agrees", async () => {
    apolloClient.writeQuery({
      query: GetTasksQuery,
      variables,
      data: tasksData(["t1", "t2"], true),
    });
    const answer = waitForAnswer();

    const list = useTaskList();
    const searching = list.search(filter);

    expect(list.tasks.value.map((task) => task.id)).toEqual(["t1", "t2"]);
    expect(list.hasNext.value).toBe(true);
    expect(list.loading.value).toBe(true);
    const generation = list.generation.value;

    answer(tasksData(["t1", "t2"], true));
    await searching;

    expect(list.generation.value).toBe(generation);
    expect(list.loading.value).toBe(false);
  });

  it("replaces the cached page when the server returns other tasks", async () => {
    apolloClient.writeQuery({ query: GetTasksQuery, variables, data: tasksData(["t1"], false) });
    const answer = waitForAnswer();

    const list = useTaskList();
    const searching = list.search(filter);
    const generation = list.generation.value;
    answer(tasksData(["t3", "t1"], false));
    await searching;

    expect(list.tasks.value.map((task) => task.id)).toEqual(["t3", "t1"]);
    expect(list.generation.value).toBe(generation + 1);
  });

  it("waits for the server when nothing is cached", async () => {
    const answer = waitForAnswer();

    const list = useTaskList();
    const searching = list.search(filter);

    expect(list.tasks.value).toEqual([]);
    answer(tasksData(["t1"], false));
    await searching;

    expect(list.tasks.value.map((task) => task.id)).toEqual(["t1"]);
  });
});
