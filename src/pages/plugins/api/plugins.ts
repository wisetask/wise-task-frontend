import { graphql } from "@/shared/api";

export const GetAdminPluginsQuery = graphql(`
  query GetAdminPlugins($page: Int!, $pageSize: Int!) {
    getAllPlugins(request: { pagination: { page: $page, pageSize: $pageSize } }) {
      items {
        id
        name
        description
        category
        pluginType
        graphType
        isValid
        isInternal
        beanName
        author {
          id
          firstName
          lastName
        }
      }
      pagination {
        hasNext
      }
    }
  }
`);

export const CreatePluginMutation = graphql(`
  mutation CreatePlugin($plugin: PluginInput!) {
    createPlugin(plugin: $plugin) {
      id
    }
  }
`);

export const UpdatePluginMutation = graphql(`
  mutation UpdatePlugin($plugin: PluginInput!) {
    updatePlugin(plugin: $plugin) {
      id
    }
  }
`);

export const DeletePluginMutation = graphql(`
  mutation DeletePlugin($id: ID!) {
    deletePlugin(id: $id)
  }
`);

export const ValidatePluginMutation = graphql(`
  mutation ValidatePlugin($id: ID!) {
    validatePlugin(id: $id)
  }
`);

export const CheckPluginImplementationMutation = graphql(`
  mutation CheckPluginImplementation($id: ID!, $file: String!) {
    checkPluginImplementation(id: $id, file: $file) {
      result
      graphTestResults {
        result
        originalResult
        timeResult
        originalTimeResult
      }
    }
  }
`);
