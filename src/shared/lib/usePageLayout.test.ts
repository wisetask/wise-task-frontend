// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { nextTick, ref } from "vue";
import { describe, expect, it } from "vitest";
import { usePageLayout } from "./usePageLayout";

async function layoutFor(width: number) {
  const page = document.createElement("div");
  Object.defineProperty(page, "offsetWidth", { value: width });
  let layout!: ReturnType<typeof usePageLayout>;
  mount({
    setup() {
      layout = usePageLayout(ref(page));
      return () => null;
    },
  });
  await nextTick();
  return {
    hasSides: layout.hasSides.value,
    isNarrow: layout.isNarrow.value,
    isPhone: layout.isPhone.value,
  };
}

describe("usePageLayout", () => {
  it("follows the width of the page itself", async () => {
    expect(await layoutFor(1440)).toEqual({ hasSides: true, isNarrow: false, isPhone: false });
    expect(await layoutFor(1044)).toEqual({ hasSides: false, isNarrow: false, isPhone: false });
    expect(await layoutFor(390)).toEqual({ hasSides: false, isNarrow: true, isPhone: true });
  });

  it("keeps the wide layout until the page is measured", async () => {
    expect(await layoutFor(0)).toEqual({ hasSides: true, isNarrow: false, isPhone: false });
  });
});
