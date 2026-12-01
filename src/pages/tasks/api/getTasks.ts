import { graphql } from "@/shared/api";

export const GetTasksQuery = graphql(`
  query GetTasks($page: Int!, $pageSize: Int!, $name: String, $category: String) {
    getAllTasks(
      request: {
        pagination: { page: $page, pageSize: $pageSize }
        filter: { name: $name, category: $category, taskType: GRAPH }
      }
    ) {
      items {
        __typename
        id
        name
        description
        category
        isPublic
        author {
          firstName
          lastName
        }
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
      pagination {
        hasNext
        totalCount
      }
    }
  }
`);
