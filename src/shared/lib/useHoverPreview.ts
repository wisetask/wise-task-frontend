import { onBeforeUnmount, shallowRef, type ShallowRef } from "vue";
import { popoverPlace } from "./popoverPlace";

export const PREVIEW_DELAY = 450;

export interface HoverPreview<T> {
  item: T;
  left: number;
  top: number;
}

export function useHoverPreview<T>(width: number, height: number) {
  const preview: ShallowRef<HoverPreview<T> | null> = shallowRef(null);
  let timer = 0;

  function hide() {
    window.clearTimeout(timer);
    preview.value = null;
  }

  function schedule(item: T, event: PointerEvent) {
    hide();
    if (event.pointerType !== "mouse" || !(event.currentTarget instanceof HTMLElement)) {
      return;
    }
    const card = event.currentTarget;
    timer = window.setTimeout(() => {
      const place = popoverPlace(
        card.getBoundingClientRect(),
        window.innerWidth,
        window.innerHeight,
        width,
        height,
      );
      if (place !== null) {
        preview.value = { item, left: place.left, top: place.top };
      }
    }, PREVIEW_DELAY);
  }

  onBeforeUnmount(() => {
    window.clearTimeout(timer);
  });

  return { preview, schedule, hide };
}
