// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import UiChips from "./UiChips.vue";

describe("UiChips", () => {
  it("marks the active option and reports a click", async () => {
    const wrapper = mount(UiChips, {
      props: { options: ["Пути", "Деревья"], active: "Пути", label: "Категории" },
    });
    const [first, second] = wrapper.findAll("button");
    expect(wrapper.attributes("aria-label")).toBe("Категории");
    expect(first.attributes("aria-pressed")).toBe("true");
    expect(second.attributes("aria-pressed")).toBe("false");
    await second.trigger("click");
    expect(wrapper.emitted("pick")).toEqual([["Деревья"]]);
  });
});
