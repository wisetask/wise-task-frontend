// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { tooltipShift } from "./tooltip";
import UiTooltip from "./UiTooltip.vue";

enableAutoUnmount(afterEach);

function mountTooltip(hotkey: string) {
  return mount(UiTooltip, {
    attachTo: document.body,
    props: { text: "Отменить", hotkey: hotkey, side: "bottom" },
    slots: { default: '<button type="button">Кнопка</button>' },
    global: { stubs: { transition: true } },
  });
}

type TooltipWrapper = ReturnType<typeof mountTooltip>;

function isShown(wrapper: TooltipWrapper): boolean {
  return wrapper.find(".ui-tooltip__bubble").exists();
}

describe("tooltip", () => {
  it("appears on mouse hover and disappears when the mouse leaves", async () => {
    const wrapper = mountTooltip("Ctrl+Z");
    expect(isShown(wrapper)).toBe(false);
    await wrapper.trigger("pointerenter", { pointerType: "mouse" });
    const bubble = wrapper.find(".ui-tooltip__bubble");
    expect(bubble.text()).toContain("Отменить");
    expect(bubble.find("kbd").text()).toBe("Ctrl+Z");
    expect(bubble.classes()).toContain("ui-tooltip__bubble--bottom");
    await wrapper.trigger("pointerleave");
    expect(isShown(wrapper)).toBe(false);
  });

  it("shows no key when there is no hotkey", async () => {
    const wrapper = mountTooltip("");
    await wrapper.trigger("pointerenter", { pointerType: "mouse" });
    expect(isShown(wrapper)).toBe(true);
    expect(wrapper.find("kbd").exists()).toBe(false);
  });

  it("does not open on touch", async () => {
    const wrapper = mountTooltip("");
    await wrapper.trigger("pointerenter", { pointerType: "touch" });
    expect(isShown(wrapper)).toBe(false);
  });

  it("hides after a click and on Esc", async () => {
    const wrapper = mountTooltip("");
    await wrapper.trigger("pointerenter", { pointerType: "mouse" });
    await wrapper.find("button").trigger("click");
    expect(isShown(wrapper)).toBe(false);
    await wrapper.trigger("pointerenter", { pointerType: "mouse" });
    await wrapper.find("button").trigger("keydown", { key: "Escape" });
    expect(isShown(wrapper)).toBe(false);
  });
});

describe("tooltip position", () => {
  it("stays in place when there is enough room", () => {
    expect(tooltipShift(100, 200, { left: 0, right: 400 })).toBe(0);
  });

  it("moves away from the edges", () => {
    expect(tooltipShift(-30, 70, { left: 0, right: 400 })).toBe(38);
    expect(tooltipShift(350, 450, { left: 0, right: 400 })).toBe(-58);
  });

  it("keeps the beginning visible when the text is wider than the space", () => {
    expect(tooltipShift(-50, 450, { left: 0, right: 400 })).toBe(58);
  });
});
