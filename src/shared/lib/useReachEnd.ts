import { onBeforeUnmount, onMounted, type Ref } from "vue";

const REACH_MARGIN = "300px";

export function useReachEnd(sentinel: Ref<HTMLElement | null>, onReach: () => void) {
  let observer: IntersectionObserver | null = null;

  onMounted(() => {
    if (typeof IntersectionObserver !== "function" || sentinel.value === null) {
      return;
    }
    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onReach();
        }
      },
      { rootMargin: REACH_MARGIN },
    );
    observer.observe(sentinel.value);
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
  });
}
