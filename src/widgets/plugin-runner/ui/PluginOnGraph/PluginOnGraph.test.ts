// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { shallowRef } from "vue";
import { describe, expect, it, vi } from "vitest";
import { addVertex, createEmptyGraph } from "@/entities/graph";
import PluginOnGraph from "./PluginOnGraph.vue";

const plugins = vi.hoisted(() => [
  {
    id: "p1",
    name: "Связность",
    description: "Проверяет, связен ли граф",
    category: "Свойства",
    pluginType: "GRAPH_PROPERTY",
    graphType: "ANY",
    isValid: true,
  },
  {
    id: "p2",
    name: "Дополнение",
    description: "",
    category: "Операции",
    pluginType: "GRAPH_NEW_GRAPH",
    graphType: "ANY",
    isValid: true,
  },
]);

vi.mock("@/features/task-conditions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/task-conditions")>();
  return { ...actual, usePlugins: () => ({ plugins: shallowRef(plugins) }) };
});

describe("PluginOnGraph", () => {
  it("offers only plugins that work on one graph", () => {
    const wrapper = mount(PluginOnGraph, {
      props: { graph: addVertex(createEmptyGraph(false), 0, 0) },
    });
    const options = wrapper.findAll("option").map((option) => option.text());
    expect(options.some((text) => text.startsWith("Связность"))).toBe(true);
    expect(options.some((text) => text.startsWith("Дополнение"))).toBe(false);
  });

  it("enables the run button after a plugin is chosen", async () => {
    const wrapper = mount(PluginOnGraph, {
      props: { graph: addVertex(createEmptyGraph(false), 0, 0) },
    });
    const button = wrapper.findAll("button").find((item) => item.text() === "Запустить");
    expect(button?.attributes("disabled")).toBeDefined();
    await wrapper.get("select").setValue("p1");
    expect(wrapper.text()).toContain("Проверяет, связен ли граф");
    expect(button?.attributes("disabled")).toBeUndefined();
  });
});
