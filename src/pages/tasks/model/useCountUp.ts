import { onBeforeUnmount, ref, watch, type Ref } from "vue";
import { motionAllowed } from "@/shared/lib/motion";
import { countStep } from "./searchMotion";

const COUNT_DURATION = 600;

export function useCountUp(target: Ref<number | null>) {
  const shown = ref<number | null>(null);
  let frame = 0;

  watch(target, (to, from) => {
    window.cancelAnimationFrame(frame);
    if (to === null || !motionAllowed()) {
      shown.value = to;
      return;
    }
    const begin = from ?? 0;
    const started = performance.now();
    function step(now: number) {
      const progress = (now - started) / COUNT_DURATION;
      shown.value = countStep(begin, to ?? 0, progress);
      if (progress < 1) {
        frame = window.requestAnimationFrame(step);
      }
    }
    frame = window.requestAnimationFrame(step);
  });

  onBeforeUnmount(() => {
    window.cancelAnimationFrame(frame);
  });

  return shown;
}
