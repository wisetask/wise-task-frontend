// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import UiBackLink from "./UiBackLink/UiBackLink.vue";
import UiButton from "./UiButton.vue";

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: "/:rest(.*)*", component: { render: () => null } }],
});

describe("UiButton", () => {
  it("is a link when it gets an address", () => {
    const wrapper = mount(UiButton, {
      props: { to: "/graphs/new", variant: "primary" },
      slots: { default: "Создать граф" },
      global: { plugins: [router] },
    });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("/graphs/new");
    expect(wrapper.attributes("type")).toBeUndefined();
    expect(wrapper.classes()).toContain("ui-button--primary");
  });

  it("stays a button without an address", () => {
    const wrapper = mount(UiButton, { props: { type: "submit", loading: true } });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("submit");
    expect(wrapper.attributes("disabled")).toBeDefined();
    expect(wrapper.attributes("aria-busy")).toBe("true");
  });
});

describe("UiBackLink", () => {
  it("leads to the given page", () => {
    const wrapper = mount(UiBackLink, {
      props: { to: "/tasks" },
      slots: { default: "Все задачи" },
      global: { plugins: [router] },
    });
    expect(wrapper.attributes("href")).toBe("/tasks");
    expect(wrapper.text()).toBe("Все задачи");
  });
});
