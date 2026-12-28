// @vitest-environment happy-dom
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import type { Plugin, TaskCondition } from "@/features/task-conditions";
import ConditionsPanel from "./ConditionsPanel.vue";

enableAutoUnmount(afterEach);

const PLUGIN: Plugin = {
  id: "tree",
  name: "Дерево",
  description: "",
  category: "Деревья",
  pluginType: "GRAPH_PROPERTY",
  graphType: "ANY",
  isValid: true,
};

describe("ConditionsPanel", () => {
  it("scrolls to the check that has just been added", async () => {
    const shown: Element[] = [];
    vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      shown.push(this);
    });
    const conditions = ref<TaskCondition[]>([]);
    const page = defineComponent(
      () => () =>
        h(ConditionsPanel, {
          conditions: conditions.value,
          "onUpdate:conditions": (value: TaskCondition[]) => {
            conditions.value = value;
          },
          plugins: [PLUGIN],
          graphType: "ANY",
          incompatible: [],
          isLoading: false,
          errorText: "",
        }),
    );
    const wrapper = mount(page, { attachTo: document.body });
    for (let count = 1; count <= 2; count++) {
      await wrapper.get('button[aria-label="Добавить: Дерево"]').trigger("click");
      await nextTick();
      await nextTick();
      expect(shown.at(-1)).toBe(wrapper.findAll(".condition")[count - 1].element);
    }
    vi.restoreAllMocks();
  });
});
