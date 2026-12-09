// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import UiBadge from "./UiBadge.vue";
import UiCheckbox from "./UiCheckbox.vue";
import UiCard from "./UiCard.vue";
import UiEmptyState from "./UiEmptyState.vue";

describe("UiCard", () => {
  it("links the title to the card for screen readers", () => {
    const wrapper = mount(UiCard, {
      props: { title: "Пароль", lead: "Новый пароль начнёт работать сразу." },
      slots: { default: "<p>форма</p>" },
    });
    const title = wrapper.find("h2");
    expect(title.text()).toBe("Пароль");
    expect(wrapper.attributes("aria-labelledby")).toBe(title.attributes("id"));
    expect(wrapper.find(".ui-card__lead").text()).toContain("Новый пароль");
    expect(wrapper.text()).toContain("форма");
  });

  it("has no header without a title", () => {
    const wrapper = mount(UiCard, { slots: { default: "<p>просто содержимое</p>" } });
    expect(wrapper.find("header").exists()).toBe(false);
    expect(wrapper.attributes("aria-labelledby")).toBeUndefined();
  });

  it("puts the actions slot next to the title and applies size and tone", () => {
    const wrapper = mount(UiCard, {
      props: { title: "Удаление аккаунта", size: "lg", tone: "danger" },
      slots: { actions: "<button>Справка</button>" },
    });
    expect(wrapper.find(".ui-card__title-row button").text()).toBe("Справка");
    expect(wrapper.classes()).toContain("ui-card--lg");
    expect(wrapper.classes()).toContain("ui-card--danger");
  });
});

describe("UiEmptyState", () => {
  it("shows the text and the actions only when they are given", () => {
    const plain = mount(UiEmptyState, { props: { text: "Ничего не нашли." } });
    expect(plain.text()).toBe("Ничего не нашли.");
    expect(plain.find(".ui-empty__actions").exists()).toBe(false);

    const withButton = mount(UiEmptyState, {
      props: { text: "Ничего не нашли." },
      slots: { actions: "<button>Сбросить фильтры</button>" },
    });
    expect(withButton.find(".ui-empty__actions button").text()).toBe("Сбросить фильтры");
  });
});

describe("UiBadge", () => {
  it("uses accent and small size by default", () => {
    const wrapper = mount(UiBadge, { slots: { default: "Ждёт" } });
    expect(wrapper.text()).toBe("Ждёт");
    expect(wrapper.classes()).toContain("ui-badge--accent");
    expect(wrapper.classes()).toContain("ui-badge--sm");
  });

  it("takes the tone and size from props", () => {
    const wrapper = mount(UiBadge, {
      props: { tone: "success", size: "md" },
      slots: { default: "Одобрен" },
    });
    expect(wrapper.classes()).toContain("ui-badge--success");
    expect(wrapper.classes()).toContain("ui-badge--md");
  });
});

describe("UiCheckbox", () => {
  it("shows the label or the slot instead of it", () => {
    const plain = mount(UiCheckbox, { props: { label: "Публичная" } });
    expect(plain.text()).toBe("Публичная");
    const rich = mount(UiCheckbox, {
      props: { label: "Согласен" },
      slots: { default: '<a href="/terms">правила</a>' },
    });
    expect(rich.find("a").attributes("href")).toBe("/terms");
    expect(rich.text()).toBe("правила");
  });
});
