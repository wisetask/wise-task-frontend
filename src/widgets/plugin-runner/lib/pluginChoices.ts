import { pluginFitsTask, pluginTypeTitle, type Plugin } from "@/features/task-conditions";
import type { UiSelectOption } from "@/shared/ui";

export function choosablePlugins(plugins: Plugin[], isDirected: boolean): Plugin[] {
  const graphType = isDirected ? "DIRECT" : "UNDIRECT";
  const result: Plugin[] = [];
  for (const plugin of plugins) {
    if (plugin.pluginType === "GRAPH_NEW_GRAPH") {
      continue;
    }
    if (!pluginFitsTask(plugin, graphType)) {
      continue;
    }
    result.push(plugin);
  }
  result.sort((left, right) => left.name.localeCompare(right.name, "ru"));
  return result;
}

export function pluginOptions(plugins: Plugin[]): UiSelectOption[] {
  const options: UiSelectOption[] = [{ value: "", label: "Выберите плагин" }];
  for (const plugin of plugins) {
    let label = plugin.name + " — " + pluginTypeTitle(plugin.pluginType).toLowerCase();
    if (!plugin.isValid) {
      label = label + ", не одобрен";
    }
    options.push({ value: plugin.id, label: label });
  }
  return options;
}
