// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PluginRunner from "./PluginRunner.vue";

function mountRunner(pluginType: "GRAPH_PROPERTY" | "GRAPH_NEW_GRAPH") {
  return mount(PluginRunner, {
    props: { pluginId: "p1", pluginType: pluginType, graphType: "ANY" },
    global: { stubs: { GraphEditor: true } },
  });
}

describe("PluginRunner", () => {
  it("shows one canvas for an ordinary plugin and two for a new graph plugin", () => {
    expect(mountRunner("GRAPH_PROPERTY").findAll(".plugin-runner__editor").length).toBe(1);
    const two = mountRunner("GRAPH_NEW_GRAPH");
    const labels = two.findAll(".plugin-runner__label");
    expect(labels.map((label) => label.text())).toEqual(["Исходный граф", "Новый граф"]);
  });

  it("does not run the plugin on an empty graph", () => {
    const wrapper = mountRunner("GRAPH_PROPERTY");
    expect(wrapper.text()).toContain("Нарисуйте граф, чтобы запустить");
    const run = wrapper.findAll("button").find((button) => button.text() === "Запустить");
    expect(run?.attributes("disabled")).toBeDefined();
  });
});
