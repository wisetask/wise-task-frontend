import { onBeforeUnmount, ref } from "vue";

const PING_TIME = 1200;

export function usePing() {
  const pinged = ref("");
  let timer = 0;

  function ping(target: string) {
    pinged.value = target;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      pinged.value = "";
    }, PING_TIME);
  }

  onBeforeUnmount(() => {
    window.clearTimeout(timer);
  });

  return { pinged, ping };
}
