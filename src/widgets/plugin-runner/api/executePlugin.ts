import { graphql } from "@/shared/api";

export const ExecutePluginOnGraphsMutation = graphql(`
  mutation ExecutePluginOnGraphs($request: ExecutePluginOnGraphsInput!) {
    executePluginOnGraphs(executePluginRequest: $request)
  }
`);
