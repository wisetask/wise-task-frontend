import { graphql } from "@/shared/api";

export const GetTaskForEditQuery = graphql(`
  query GetTaskForEdit($id: ID!) {
    getTask(id: $id) {
      __typename
      id
      name
      description
      category
      isPublic
      author {
        id
      }
      ... on TaskGraph {
        isHiddenMistake
        graphType
        rule {
          isColor
          isEdit
          isMove
          isDelete
        }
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
        conditions {
          plugin {
            id
            name
          }
          value
          mistakeText
          sign
          pluginType
        }
      }
    }
  }
`);
