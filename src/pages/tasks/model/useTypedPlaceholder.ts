import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { motionAllowed } from "@/shared/lib/motion";
import { BASE_PLACEHOLDER, placeholderFrame } from "./searchMotion";

const TYPE_STEP = 70;
const FULL_BASE = BASE_PLACEHOLDER.length - 1;

export function useTypedPlaceholder(
  text: Ref<string>,
  focused: Ref<boolean>,
  examples: () => string[],
) {
  const placeholder = ref(BASE_PLACEHOLDER);
  let step = FULL_BASE;
  let timer = 0;

  function typeNext() {
    if (focused.value || examples().length === 0 || !motionAllowed()) {
      placeholder.value = BASE_PLACEHOLDER;
      step = FULL_BASE;
    } else if (text.value === "") {
      step = step + 1;
      placeholder.value = placeholderFrame([BASE_PLACEHOLDER, ...examples()], step);
    }
    timer = window.setTimeout(typeNext, TYPE_STEP);
  }

  onMounted(() => {
    timer = window.setTimeout(typeNext, TYPE_STEP);
  });

  onBeforeUnmount(() => {
    window.clearTimeout(timer);
  });

  return placeholder;
}
