import { ref } from "vue";
import { motionAllowed } from "./motion";

export const BACKDROPS_KEY = "wisetask.backdrops";

function readPageBackdrops(): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  return document.documentElement.dataset.backdrops === "on";
}

const backdropsOn = ref(readPageBackdrops());

export function parseBackdropsOn(value: string | null | undefined): boolean {
  return value === "on";
}

export function areBackdropsOn(): boolean {
  return backdropsOn.value;
}

export function backdropsAllowed(): boolean {
  return backdropsOn.value && motionAllowed();
}

export function setBackdropsOn(value: boolean) {
  backdropsOn.value = value;
  document.documentElement.dataset.backdrops = value ? "on" : "off";
  try {
    window.localStorage.setItem(BACKDROPS_KEY, value ? "on" : "off");
  } catch {
    return;
  }
}
