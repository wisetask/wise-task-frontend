// @vitest-environment happy-dom
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import type { TourStep } from "../lib/tour";
import GuidedTour from "./GuidedTour.vue";

enableAutoUnmount(afterEach);

const STEPS: TourStep[] = [
  { target: "", title: "Вкладки", text: "Первый шаг" },
  { target: "", title: "Форма", text: "Второй шаг" },
];

function button(text: string): HTMLButtonElement | undefined {
  return [...document.querySelectorAll("button")].find((item) => item.textContent?.includes(text));
}

describe("GuidedTour", () => {
  it("tells the page about every step so that it can open the right tab", async () => {
    const wrapper = mount(GuidedTour, {
      props: { id: "test", steps: STEPS, autoStart: false },
      attachTo: document.body,
    });
    wrapper.vm.start();
    await nextTick();
    expect(wrapper.emitted("step")).toEqual([[0]]);
    button("Дальше")?.click();
    await nextTick();
    expect(wrapper.emitted("step")).toEqual([[0], [1]]);
  });
});
