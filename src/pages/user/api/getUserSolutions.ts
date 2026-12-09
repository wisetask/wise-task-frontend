import { graphql } from "@/shared/api";

export const GetUserSolutionsQuery = graphql(`
  query GetUserSolutions($authorId: String!, $page: Int!, $pageSize: Int!) {
    getAllTaskSolutions(
      request: { authorId: $authorId, pagination: { page: $page, pageSize: $pageSize } }
    ) {
      items {
        id
        isCorrect
        task {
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
