import { graphql } from "@/shared/api";

export const GetMySolutionsQuery = graphql(`
  query GetMySolutions($authorId: String!, $isCorrect: Boolean, $page: Int!, $pageSize: Int!) {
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
          ... on TaskGraph {
            graph {
              id
              isDirect
              vertexList {
                id
                weight
                label
                xCoordinate
                yCoordinate
                color
              }
              edgeList {
                source
                target
                weight
                label
                color
              }
            }
          }
        }
      }
      pagination {
        hasNext
        totalCount
      }
    }
  }
`);
