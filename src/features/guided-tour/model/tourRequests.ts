import { ref } from "vue";

export const tourRequest = ref(0);

export function requestTour() {
  tourRequest.value = tourRequest.value + 1;
}
