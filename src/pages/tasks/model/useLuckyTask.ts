import { ref } from "vue";
import { motionAllowed } from "@/shared/lib/motion";
import type { TaskListItem } from "./taskList";

const ROLL_TIME = 750;

function wait(time: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, time);
  });
}

export function useLuckyTask(pick: () => Promise<TaskListItem | null>) {
  const rolling = ref(false);
  const failed = ref(false);
  const impatience = ref(0);

  async function roll(): Promise<TaskListItem | null> {
    if (rolling.value) {
      impatience.value = impatience.value + 1;
      return null;
    }
    impatience.value = 0;
    rolling.value = true;
    failed.value = false;
    const started = performance.now();
    const task = await pick();
    const waited = performance.now() - started;
    if (motionAllowed() && waited < ROLL_TIME) {
      await wait(ROLL_TIME - waited);
    }
    rolling.value = false;
    failed.value = task === null;
    return task;
  }

  return { rolling, failed, impatience, roll };
}
