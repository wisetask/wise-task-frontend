import { computed, type Ref } from "vue";
import { PHONE_UP_TO, THREE_COLUMNS_FROM, TWO_COLUMNS_FROM } from "@/shared/config/breakpoints";
import { useElementSize } from "./useElementSize";

export function usePageLayout(page: Ref<HTMLElement | null>) {
  const { width } = useElementSize(page);
  const hasSides = computed(() => width.value === 0 || width.value >= THREE_COLUMNS_FROM);
  const isNarrow = computed(() => width.value > 0 && width.value < TWO_COLUMNS_FROM);
  const isPhone = computed(() => width.value > 0 && width.value < PHONE_UP_TO);

  return { hasSides, isNarrow, isPhone };
}
