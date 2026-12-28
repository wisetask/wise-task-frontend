import { gql } from "@apollo/client/core";
import { describe, expect, it } from "vitest";
import { createCache } from "./cache";

const QUERY = gql`
  query Graphs {
    getAllGraphs {
      items {
        id
        vertexList {
          id
          label
          color
        }
      }
    }
  }
`;

function graph(id: string, label: string, color: string) {
  return { __typename: "Graph", id, vertexList: [{ __typename: "Vertex", id: 1, label, color }] };
}

describe("createCache", () => {
  it("does not mix up vertices with the same number from different graphs", () => {
    const cache = createCache();
    const data = {
      getAllGraphs: {
        __typename: "GetAllGraphsResponse",
        items: [graph("task", "A", "GRAY"), graph("answer", "B", "RED")],
      },
    };
    cache.writeQuery({ query: QUERY, data });
    expect(cache.readQuery({ query: QUERY })).toEqual(data);
  });
});
