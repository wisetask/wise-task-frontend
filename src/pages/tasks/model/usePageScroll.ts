import { onBeforeUnmount, onMounted, ref, shallowRef, type Ref } from "vue";
import { motionAllowed } from "@/shared/lib/motion";

const STUCK_AFTER = 60;
const TOP_BUTTON_AFTER = 900;

function findScroller(element: HTMLElement | null): HTMLElement | null {
  let current = element?.parentElement ?? null;
  while (current !== null) {
    const overflow = window.getComputedStyle(current).overflowY;
    if (overflow === "auto" || overflow === "scroll") {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

export function usePageScroll(page: Ref<HTMLElement | null>, onScroll: () => void) {
  const scroller = shallowRef<HTMLElement | null>(null);
  const stuck = ref(false);
  const showTop = ref(false);
  let target: HTMLElement | Window = window;

  function update() {
    onScroll();
    const offset = scroller.value === null ? window.scrollY : scroller.value.scrollTop;
    stuck.value = offset > STUCK_AFTER;
    showTop.value = offset > TOP_BUTTON_AFTER;
  }

  function scrollToTop() {
    target.scrollTo({ top: 0, behavior: motionAllowed() ? "smooth" : "auto" });
  }

  onMounted(() => {
    scroller.value = findScroller(page.value);
    target = scroller.value ?? window;
    target.addEventListener("scroll", update, { passive: true });
  });

  onBeforeUnmount(() => {
    target.removeEventListener("scroll", update);
  });

  return { scroller, stuck, showTop, scrollToTop };
}
