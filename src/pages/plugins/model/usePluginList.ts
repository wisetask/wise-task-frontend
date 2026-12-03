import { ref, shallowRef } from "vue";
import { apolloClient } from "@/shared/api";
import {
  CheckPluginImplementationMutation,
  CreatePluginMutation,
  DeletePluginMutation,
  GetAdminPluginsQuery,
  UpdatePluginMutation,
  ValidatePluginMutation,
} from "../api/plugins";
import { toAdminPlugin, type AdminPlugin, type PluginInput } from "../lib/pluginForm";
import type { BackendTestResult } from "../lib/pluginList";

export const PAGE_SIZE = 50;
export const MAX_PAGES = 20;

export interface ImplementationCheck {
  result: boolean;
  tests: BackendTestResult[];
}

export function usePluginList() {
  const plugins = shallowRef<AdminPlugin[]>([]);
  const loading = ref(false);
  const error = shallowRef<unknown>(null);

  async function load() {
    loading.value = true;
    error.value = null;
    const items: AdminPlugin[] = [];
    try {
      for (let page = 0; page < MAX_PAGES; page++) {
        const { data } = await apolloClient.query({
          query: GetAdminPluginsQuery,
          variables: { page: page, pageSize: PAGE_SIZE },
          fetchPolicy: "network-only",
        });
        const response = data.getAllPlugins;
        for (const item of response.items ?? []) {
          items.push(toAdminPlugin(item));
        }
        if (response.pagination?.hasNext !== true) {
          break;
        }
      }
      plugins.value = items;
    } catch (caught) {
      error.value = caught;
    } finally {
      loading.value = false;
    }
  }

  async function save(input: PluginInput) {
    if (input.id === null) {
      await apolloClient.mutate({ mutation: CreatePluginMutation, variables: { plugin: input } });
    } else {
      await apolloClient.mutate({ mutation: UpdatePluginMutation, variables: { plugin: input } });
    }
    await load();
  }

  async function remove(id: string) {
    await apolloClient.mutate({ mutation: DeletePluginMutation, variables: { id: id } });
    const left: AdminPlugin[] = [];
    for (const plugin of plugins.value) {
      if (plugin.id !== id) {
        left.push(plugin);
      }
    }
    plugins.value = left;
  }

  async function approve(id: string) {
    await apolloClient.mutate({ mutation: ValidatePluginMutation, variables: { id: id } });
    const next: AdminPlugin[] = [];
    for (const plugin of plugins.value) {
      if (plugin.id === id) {
        next.push({
          id: plugin.id,
          name: plugin.name,
          description: plugin.description,
          category: plugin.category,
          pluginType: plugin.pluginType,
          graphType: plugin.graphType,
          isValid: true,
          isInternal: plugin.isInternal,
          className: plugin.className,
          author: plugin.author,
          authorId: plugin.authorId,
        });
      } else {
        next.push(plugin);
      }
    }
    plugins.value = next;
  }

  async function checkImplementation(id: string, file: string): Promise<ImplementationCheck> {
    const { data } = await apolloClient.mutate({
      mutation: CheckPluginImplementationMutation,
      variables: { id: id, file: file },
    });
    const tests: BackendTestResult[] = [];
    if (!data) {
      return { result: false, tests: tests };
    }
    const response = data.checkPluginImplementation;
    for (const item of response.graphTestResults) {
      if (item) {
        tests.push({
          result: item.result,
          originalResult: item.originalResult,
          timeResult: item.timeResult,
          originalTimeResult: item.originalTimeResult,
        });
      }
    }
    return { result: response.result, tests: tests };
  }

  return { plugins, loading, error, load, save, remove, approve, checkImplementation };
}
