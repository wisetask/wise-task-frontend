// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PREVIEW_DELAY, useHoverPreview } from "./useHoverPreview";

function mountPreview() {
  let api!: ReturnType<typeof useHoverPreview<string>>;
  const wrapper = mount({
    setup() {
      api = useHoverPreview<string>(100, 100);
      return () => null;
    },
  });
  return { wrapper, api };
}

function enter(pointerType: string): PointerEvent {
  const event = new PointerEvent("pointerenter", { pointerType });
  Object.defineProperty(event, "currentTarget", { value: document.createElement("div") });
  return event;
}

describe("useHoverPreview", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the item after a pause", () => {
    const { api } = mountPreview();
    api.schedule("задача", enter("mouse"));
    vi.advanceTimersByTime(PREVIEW_DELAY - 1);
    expect(api.preview.value).toBeNull();
    vi.advanceTimersByTime(1);
    expect(api.preview.value?.item).toBe("задача");
  });

  it("shows nothing when the pointer has already left", () => {
    const { api } = mountPreview();
    api.schedule("задача", enter("mouse"));
    api.hide();
    vi.advanceTimersByTime(PREVIEW_DELAY);
    expect(api.preview.value).toBeNull();
  });

  it("ignores touches", () => {
    const { api } = mountPreview();
    api.schedule("задача", enter("touch"));
    vi.advanceTimersByTime(PREVIEW_DELAY);
    expect(api.preview.value).toBeNull();
  });

  it("does not open after the page is closed", () => {
    const { api, wrapper } = mountPreview();
    api.schedule("задача", enter("mouse"));
    wrapper.unmount();
    vi.advanceTimersByTime(PREVIEW_DELAY);
    expect(api.preview.value).toBeNull();
  });
});
