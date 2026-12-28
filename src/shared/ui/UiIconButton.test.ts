// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import UiIconButton from "./UiIconButton.vue";

enableAutoUnmount(afterEach);

describe("UiIconButton", () => {
  it("passes extra attributes to the button, not to the tooltip wrapper", () => {
    const wrapper = mount(UiIconButton, {
      props: { label: "Очистить холст" },
      attrs: { class: "toolbar__clear", "data-testid": "clear", "aria-describedby": "hint" },
    });

    const button = wrapper.get("button");
    expect(button.classes()).toContain("toolbar__clear");
    expect(button.classes()).toContain("ui-icon-button");
    expect(button.attributes("data-testid")).toBe("clear");
    expect(button.attributes("aria-describedby")).toBe("hint");
    expect(wrapper.get(".ui-tooltip").attributes("data-testid")).toBeUndefined();
  });

  it("keeps its own label and emits click", async () => {
    const wrapper = mount(UiIconButton, { props: { label: "Правила задачи" } });

    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("Правила задачи");
    await button.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });
});
