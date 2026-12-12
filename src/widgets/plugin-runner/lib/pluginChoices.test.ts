import { describe, expect, it } from "vitest";
import type { Plugin } from "@/features/task-conditions";
import { choosablePlugins, pluginOptions } from "./pluginChoices";

function plugin(
  id: string,
  name: string,
  pluginType: Plugin["pluginType"],
  graphType: Plugin["graphType"],
): Plugin {
  return {
    id: id,
    name: name,
    description: "",
    category: "Свойства",
    pluginType: pluginType,
    graphType: graphType,
    isValid: true,
  };
}

describe("plugin choices", () => {
  const plugins = [
    plugin("p1", "Связность", "GRAPH_PROPERTY", "ANY"),
    plugin("p2", "Дополнение", "GRAPH_NEW_GRAPH", "ANY"),
    plugin("p3", "Число вершин", "GRAPH_CHARACTERISTIC", "UNDIRECT"),
    plugin("p4", "Сильная связность", "GRAPH_PROPERTY", "DIRECT"),
  ];

  it("keeps one graph plugins that fit the graph and sorts them by name", () => {
    const undirected = choosablePlugins(plugins, false);
    expect(undirected.map((item) => item.id)).toEqual(["p1", "p3"]);
    const directed = choosablePlugins(plugins, true);
    expect(directed.map((item) => item.id)).toEqual(["p1", "p4"]);
  });

  it("labels options with the plugin type", () => {
    const options = pluginOptions([plugins[0]]);
    expect(options[0]).toEqual({ value: "", label: "Выберите плагин" });
    expect(options[1].value).toBe("p1");
    expect(options[1].label.startsWith("Связность — ")).toBe(true);
    const pending = plugin("p5", "Новый", "GRAPH_PROPERTY", "ANY");
    pending.isValid = false;
    expect(pluginOptions([pending])[1].label.endsWith(", не одобрен")).toBe(true);
  });
});
