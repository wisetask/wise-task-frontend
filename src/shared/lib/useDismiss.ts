import { onBeforeUnmount, onMounted, type Ref } from "vue";

export function useDismiss(element: Ref<HTMLElement | null>, close: () => void) {
  function onPointerDown(event: PointerEvent) {
    const { target } = event;
    if (element.value !== null && target instanceof Node && !element.value.contains(target)) {
      close();
    }
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      close();
    }
  }

  onMounted(() => {
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeydown);
  });

  onBeforeUnmount(() => {
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("keydown", onKeydown);
  });
}
