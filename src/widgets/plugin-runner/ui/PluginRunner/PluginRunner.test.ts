// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PluginRunner from "./PluginRunner.vue";

function mountRunner(
  pluginType: "GRAPH_PROPERTY" | "GRAPH_NEW_GRAPH",
  graphType: "ANY" | "DIRECT" = "ANY",
) {
  return mount(PluginRunner, {
    props: { pluginId: "p1", pluginType: pluginType, graphType: graphType },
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

  it("lets a plugin for any graph run on a directed graph too", () => {
    expect(mountRunner("GRAPH_PROPERTY").text()).toContain("Ориентированный граф");
    expect(mountRunner("GRAPH_PROPERTY", "DIRECT").text()).not.toContain("Ориентированный граф");
  });

  it("opens the runner on the whole screen and closes it with Escape", async () => {
    const wrapper = mountRunner("GRAPH_PROPERTY");
    const expand = wrapper.findAll("button").find((button) => button.text() === "Развернуть");
    await expand?.trigger("click");
    expect(document.body.querySelector(".plugin-runner--expanded")).not.toBeNull();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await wrapper.vm.$nextTick();
    expect(document.body.querySelector(".plugin-runner--expanded")).toBeNull();
    wrapper.unmount();
  });

  it("offers to open a graph from a file for every canvas", () => {
    const two = mountRunner("GRAPH_NEW_GRAPH");
    const buttons = two.findAll("button").filter((button) => button.text() === "Открыть файл");
    expect(buttons.length).toBe(2);
    expect(two.find('input[type="file"]').attributes("accept")).toContain(".json");
  });

  it("does not run the plugin on an empty graph", () => {
    const wrapper = mountRunner("GRAPH_PROPERTY");
    expect(wrapper.text()).toContain("Нарисуйте граф, чтобы запустить");
    const run = wrapper.findAll("button").find((button) => button.text() === "Запустить");
    expect(run?.attributes("disabled")).toBeDefined();
  });
});
