import { computed, ref, watch, type Ref } from "vue";
import { useElementSize } from "@/shared/lib/useElementSize";
import { panelPlace, toolsInRow } from "./editorLayout";

export function useEditorLayout(root: Ref<HTMLElement | null>) {
  const { width, height } = useElementSize(root);
  const place = computed(() => panelPlace(width.value));
  const inRow = computed(() => toolsInRow(width.value, height.value));
  const panelOpen = ref(true);

  watch(place, (next, before) => {
    if (next === "side" || before === "side") {
      panelOpen.value = next === "side";
    }
  });

  return { width, place, inRow, panelOpen };
}
