// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import { PRIVACY_URL, TERMS_URL } from "../lib/legalLinks";
import SignUpForm from "./SignUpForm.vue";

const signUp = vi.hoisted(() => vi.fn());

vi.mock("../model/useSignUp", () => ({
  useSignUp: () => ({ signUp: signUp, loading: ref(false), error: ref(null) }),
}));

describe("SignUpForm", () => {
  it("links to the privacy policy and the terms of use in a new tab", () => {
    const wrapper = mount(SignUpForm);
    const links = wrapper.findAll(".legal-consent__link");
    expect(links.length).toBe(2);
    expect(links[0].attributes("href")).toBe(PRIVACY_URL);
    expect(links[1].attributes("href")).toBe(TERMS_URL);
    expect(links[0].attributes("target")).toBe("_blank");
    expect(links[0].attributes("rel")).toContain("noopener");
  });

  it("blocks sign up until the documents are accepted", async () => {
    const wrapper = mount(SignUpForm);
    const button = wrapper.find('button[type="submit"]');
    expect(button.attributes("disabled")).toBeDefined();

    await wrapper.find("form").trigger("submit");
    expect(signUp).not.toHaveBeenCalled();

    await wrapper.find('.legal-consent input[type="checkbox"]').setValue(true);
    expect(button.attributes("disabled")).toBeUndefined();
  });
});
