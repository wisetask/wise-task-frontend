import { ApolloError } from "@apollo/client/core";
import { fromBackendGraph, type Graph } from "@/entities/graph";
import { apolloClient, graphql, readFragment, type FragmentOf } from "@/shared/api";
import { arrangeGeneratedGraph } from "../model/generation";

const LibraryGraphFields = graphql(`
  fragment LibraryGraphFields on Graph {
    id
    vertexCount
    edgeCount
    author {
      id
      firstName
      lastName
    }
    ...LibraryGraphStructure
  }
`);

const LibraryGraphStructure = graphql(`
  fragment LibraryGraphStructure on Graph {
    name
    isDirect
    vertexList {
      id
      label
      weight
      xCoordinate
      yCoordinate
      color
    }
    edgeList {
      source
      target
      label
      weight
      color
    }
  }
`);

export const GetLibraryGraphs = graphql(`
  query GetLibraryGraphs($request: GetAllGraphsRequestInput!) {
    getAllGraphs(request: $request) {
      items {
        ...LibraryGraphFields
      }
      pagination {
        hasNext
      }
    }
  }
`);

const GetLibraryGraph = graphql(`
  query GetLibraryGraph($id: ID!) {
    getGraphById(id: $id) {
      ...LibraryGraphFields
    }
  }
`);

export const CreateLibraryGraph = graphql(`
  mutation CreateLibraryGraph($graph: GraphInput!) {
    createGraph(graph: $graph) {
      id
    }
  }
`);

export const GenerateLibraryGraph = graphql(`
  mutation GenerateLibraryGraph($request: GenerateGraphRequest!) {
    generateGraph(generateGraphRequest: $request) {
      ...LibraryGraphStructure
    }
  }
`);

export const DeleteLibraryGraph = graphql(`
  mutation DeleteLibraryGraph($id: ID!) {
    deleteGraph(id: $id)
  }
`);

export interface LibraryGraph {
  id: string;
  title: string;
  authorId: string | null;
  authorName: string;
  vertexCount: number;
  edgeCount: number;
  graph: Graph;
}

export function readLibraryGraph(item: FragmentOf<typeof LibraryGraphFields>): LibraryGraph {
  const data = readFragment(LibraryGraphFields, item);
  const graph = readLibraryGraphStructure(data);
  let authorName = "";
  if (data.author) {
    authorName = [data.author.firstName, data.author.lastName].join(" ").trim();
  }
  return {
    id: data.id,
    title: graph.name.trim() || "Без названия",
    authorId: data.author?.id ?? null,
    authorName: authorName || "Автор неизвестен",
    vertexCount: data.vertexCount,
    edgeCount: data.edgeCount,
    graph: graph,
  };
}

export function readLibraryGraphStructure(item: FragmentOf<typeof LibraryGraphStructure>): Graph {
  const data = readFragment(LibraryGraphStructure, item);
  return arrangeGeneratedGraph(fromBackendGraph(data).graph);
}

export async function loadLibraryGraph(id: string): Promise<LibraryGraph | null> {
  try {
    const result = await apolloClient.query({
      query: GetLibraryGraph,
      variables: { id: id },
      fetchPolicy: "no-cache",
    });
    const graph = result.data.getGraphById;
    if (!graph) {
      return null;
    }
    return readLibraryGraph(graph);
  } catch (error) {
    if (
      error instanceof ApolloError &&
      error.graphQLErrors.some(
        (issue) =>
          issue.extensions?.classification === "NOT_FOUND" ||
          issue.extensions?.code === "NOT_FOUND",
      )
    ) {
      return null;
    }
    throw error;
  }
}
