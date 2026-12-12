import { describe, expect, it } from "vitest";
import { previewPathUrl } from "./previewPath";

const base = "/wise-task-frontend/pr-preview/pr-178/";

describe("previewPathUrl", () => {
  it("puts the saved page back inside the preview", () => {
    expect(previewPathUrl(base, "?preview-path=" + encodeURIComponent("tasks/5?tab=1"))).toBe(
      base + "tasks/5?tab=1",
    );
    expect(previewPathUrl(base, "?preview-path=%2Fgraphs")).toBe(base + "graphs");
  });

  it("does nothing outside previews or without a saved page", () => {
    expect(previewPathUrl("/wise-task-frontend/", "?preview-path=tasks")).toBeNull();
    expect(previewPathUrl(base, "")).toBeNull();
    expect(previewPathUrl(base, "?redirect=%2Ftasks")).toBeNull();
  });
});
