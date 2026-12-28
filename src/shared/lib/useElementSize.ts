import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";

export function useElementSize(element: Ref<HTMLElement | null>) {
  const width = ref(0);
  const height = ref(0);
  let observer: ResizeObserver | null = null;

  function measure() {
    if (element.value === null || element.value.offsetWidth === 0) {
      return;
    }
    width.value = element.value.offsetWidth;
    height.value = element.value.offsetHeight;
  }

  onMounted(() => {
    measure();
    if (typeof ResizeObserver === "function" && element.value !== null) {
      observer = new ResizeObserver(measure);
      observer.observe(element.value);
    }
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
  });

  return { width, height };
}
