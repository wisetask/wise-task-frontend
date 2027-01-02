import { onBeforeUnmount, ref } from "vue";

const TOAST_TIME = 7000;

export interface Toast {
  key: number;
  text: string;
  actionText: string;
  action: (() => void) | null;
}

export function useToast() {
  const toast = ref<Toast | null>(null);
  let count = 0;
  let timer = 0;

  function hide() {
    toast.value = null;
  }

  function show(text: string, actionText = "", action: (() => void) | null = null) {
    count = count + 1;
    toast.value = { key: count, text, actionText, action };
    window.clearTimeout(timer);
    timer = window.setTimeout(hide, TOAST_TIME);
  }

  function runAction() {
    toast.value?.action?.();
    hide();
  }

  onBeforeUnmount(() => {
    window.clearTimeout(timer);
  });

  return { toast, show, hide, runAction };
}
