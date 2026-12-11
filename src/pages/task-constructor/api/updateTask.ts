import { graphql } from "@/shared/api";

export const UpdateTaskGraphMutation = graphql(`
  mutation UpdateTaskGraph($task: TaskGraphInput!) {
    updateTaskGraph(task: $task) {
      id
      name
    }
  }
`);
