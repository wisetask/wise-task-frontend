import { nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";

const HIDDEN = { top: 0, height: 0, visible: false };

export function useActiveIndicator(
  list: Ref<HTMLElement | null>,
  activeSelector: string,
  changes: () => unknown,
) {
  const indicator = ref(HIDDEN);

  function move() {
    if (list.value === null) {
      return;
    }
    const active = list.value.querySelector<HTMLElement>(activeSelector);
    indicator.value =
      active === null
        ? HIDDEN
        : { top: active.offsetTop, height: active.offsetHeight, visible: true };
  }

  watch(changes, () => nextTick(move));

  onMounted(() => {
    window.addEventListener("resize", move);
    nextTick(move);
  });

  onBeforeUnmount(() => {
    window.removeEventListener("resize", move);
  });

  return indicator;
}
