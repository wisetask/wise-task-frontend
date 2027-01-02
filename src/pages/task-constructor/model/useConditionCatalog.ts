import { computed, ref, watch, type Ref } from "vue";
import { pluginFitsTask, usePlugins, type Plugin } from "@/features/task-conditions";
import type { ConstructorTab, TaskDraft } from "./taskDraft";
import { graphTypeInput } from "./taskInput";

export function useConditionCatalog(draft: Ref<TaskDraft>, activeTab: Ref<ConstructorTab>) {
  const isWanted = ref(false);
  const { plugins, loading, error, retry } = usePlugins(isWanted);
  const graphType = computed(() => graphTypeInput(draft.value.rules.direction));

  const incompatible = computed(() => {
    const pluginsById = new Map<string, Plugin>();
    for (const plugin of plugins.value) {
      pluginsById.set(plugin.id, plugin);
    }
    const numbers: number[] = [];
    draft.value.conditions.forEach((condition, index) => {
      const plugin = pluginsById.get(condition.pluginId);
      if (plugin !== undefined && !pluginFitsTask(plugin, graphType.value)) {
        numbers.push(index + 1);
      }
    });
    return numbers;
  });

  watch(activeTab, (tab) => {
    if (tab === "conditions") {
      isWanted.value = true;
    }
  });

  return { plugins, loading, error, retry, graphType, incompatible };
}
