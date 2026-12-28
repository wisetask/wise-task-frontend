// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { applyPageMeta, setPageTitle } from "./pageMeta";

describe("page meta", () => {
  beforeEach(() => {
    document.head.innerHTML =
      '<meta name="description" /><meta name="robots" /><link rel="canonical" />';
  });

  it("adds the site name to the title once", () => {
    setPageTitle("Вход");
    expect(document.title).toBe("Вход — WiseTask");
    setPageTitle("WiseTask — графы");
    expect(document.title).toBe("WiseTask — графы");
  });

  it("updates the tags that are already on the page", () => {
    applyPageMeta({ title: "Вход", description: "Войдите", path: "/sign-in", isIndexed: false });
    const { head } = document;
    expect(head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe("Войдите");
    expect(head.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
    expect(head.querySelector("link")?.getAttribute("href")).toBe("https://wisetask.ru/sign-in");
  });
});
