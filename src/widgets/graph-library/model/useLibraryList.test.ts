import { ApolloLink, Observable } from "@apollo/client/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { effectScope } from "vue";
import { apolloClient } from "@/shared/api";
import { emptyLibraryFilters } from "./filters";
import { useLibraryList } from "./useLibraryList";

const link = apolloClient.link;
let answers: string[][] = [];

function backendGraph(name: string) {
  return {
    __typename: "Graph",
    id: "id-" + name,
    name,
    isDirect: false,
    vertexCount: 1,
    edgeCount: 0,
    author: { __typename: "Profile", id: "u", firstName: "Анна", lastName: "К" },
    vertexList: [
      {
        __typename: "Vertex",
        id: 1,
        label: name,
        weight: 0,
        xCoordinate: 0,
        yCoordinate: 0,
        color: "GRAY",
      },
    ],
    edgeList: [],
  };
}

function openLibrary() {
  const list = effectScope().run(useLibraryList);
  if (list === undefined) {
    throw new Error("Список не создан");
  }
  return list;
}

beforeEach(() => {
  answers = [];
  apolloClient.setLink(
    new ApolloLink(
      () =>
        new Observable((observer) => {
          const names = answers.shift();
          if (names === undefined) {
            observer.error(new Error("offline"));
            return;
          }
          observer.next({
            data: {
              getAllGraphs: {
                __typename: "GetAllGraphsResponse",
                items: names.map(backendGraph),
                pagination: { __typename: "PaginationResponse", hasNext: false },
              },
            },
          });
          observer.complete();
        }),
    ),
  );
});

afterEach(async () => {
  apolloClient.setLink(link);
  await apolloClient.clearStore();
});

describe("useLibraryList", () => {
  it("shows the previous list at once and then the fresh one", async () => {
    answers = [["Старый"], ["Новый", "Старый"]];
    await openLibrary().load(emptyLibraryFilters(), undefined, true);
    const again = openLibrary();
    const refresh = again.load(emptyLibraryFilters(), undefined, true);
    expect(again.items.map((item) => item.title)).toEqual(["Старый"]);
    expect(again.loading).toBe(false);
    await refresh;
    expect(again.items.map((item) => item.title)).toEqual(["Новый", "Старый"]);
  });

  it("keeps the vertices of every graph its own", async () => {
    answers = [["Первый", "Второй"]];
    const list = openLibrary();
    await list.load(emptyLibraryFilters(), undefined, true);
    expect(list.items.map((item) => item.graph.vertices[0].label)).toEqual(["Первый", "Второй"]);
  });

  it("leaves the previous list on the screen when the refresh fails", async () => {
    answers = [["Старый"]];
    await openLibrary().load(emptyLibraryFilters(), undefined, true);
    const again = openLibrary();
    await again.load(emptyLibraryFilters(), undefined, true);
    expect(again.failed).toBe(true);
    expect(again.items).toHaveLength(1);
  });
});
