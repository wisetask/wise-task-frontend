import { computed, onBeforeUnmount, ref, watch, type Ref } from "vue";
import { isRightAnswer, NONE_OPTION, type Choice, type TraceStep } from "@/entities/graph";

export const RIGHT_PAUSE = 1400;
export const WRONG_PAUSE = 2600;

export const SPEEDS: Record<string, number> = {
  slow: 1800,
  normal: 1100,
  fast: 550,
};

export function usePlayer(steps: Ref<TraceStep[]>) {
  const index = ref(0);
  const playing = ref(false);
  const speed = ref("normal");
  const mode = ref("watch");
  const picked = ref<string[]>([]);
  const submitted = ref(false);
  const revealed = ref(false);
  const continueIn = ref(0);
  let timer = 0;
  let continueTimer = 0;
  let resumeAfter = false;

  const step = computed<TraceStep | null>(() => {
    if (steps.value.length === 0) {
      return null;
    }
    return steps.value[Math.min(index.value, steps.value.length - 1)];
  });

  const isLast = computed(() => index.value >= steps.value.length - 1);

  const pending = computed<Choice | null>(() => {
    if (mode.value !== "try" || isLast.value) {
      return null;
    }
    return steps.value[index.value + 1].choice;
  });

  const answered = computed(() => submitted.value || revealed.value);
  const correct = computed(
    () => pending.value !== null && isRightAnswer(pending.value, picked.value),
  );

  function stop() {
    playing.value = false;
    window.clearInterval(timer);
    window.clearTimeout(continueTimer);
    continueIn.value = 0;
    resumeAfter = false;
  }

  function waitForAnswer() {
    const wasPlaying = playing.value;
    stop();
    resumeAfter = wasPlaying;
  }

  function resetAnswer() {
    picked.value = [];
    submitted.value = false;
    revealed.value = false;
  }

  function next() {
    if (isLast.value) {
      stop();
      return;
    }
    if (pending.value !== null && !answered.value) {
      waitForAnswer();
      return;
    }
    if (pending.value !== null && answered.value) {
      continueNow();
      return;
    }
    index.value = index.value + 1;
    resetAnswer();
  }

  function back() {
    stop();
    if (index.value > 0) {
      index.value = index.value - 1;
      resetAnswer();
    }
  }

  function jump(position: number) {
    stop();
    index.value = Math.max(0, Math.min(position, steps.value.length - 1));
    resetAnswer();
  }

  function restart() {
    jump(0);
  }

  function tick() {
    if (pending.value !== null && !answered.value) {
      waitForAnswer();
      return;
    }
    next();
    if (isLast.value) {
      stop();
    }
  }

  function play() {
    window.clearTimeout(continueTimer);
    continueIn.value = 0;
    if (pending.value !== null && answered.value) {
      index.value = index.value + 1;
      resetAnswer();
    }
    if (isLast.value) {
      index.value = 0;
      resetAnswer();
    }
    playing.value = true;
    window.clearInterval(timer);
    timer = window.setInterval(tick, SPEEDS[speed.value]);
  }

  function toggle() {
    if (playing.value) {
      stop();
    } else {
      play();
    }
  }

  function continueNow() {
    window.clearTimeout(continueTimer);
    continueIn.value = 0;
    const resume = resumeAfter;
    resumeAfter = false;
    index.value = Math.min(index.value + 1, steps.value.length - 1);
    resetAnswer();
    if (resume && !isLast.value) {
      play();
    }
  }

  function scheduleContinue(pause: number) {
    window.clearTimeout(continueTimer);
    continueIn.value = pause;
    continueTimer = window.setTimeout(continueNow, pause);
  }

  function submit() {
    if (answered.value || picked.value.length === 0) {
      return;
    }
    submitted.value = true;
    scheduleContinue(correct.value ? RIGHT_PAUSE : WRONG_PAUSE);
  }

  function pick(optionId: string) {
    if (answered.value || pending.value === null) {
      return;
    }
    if (!pending.value.multiple) {
      picked.value = [optionId];
      submit();
      return;
    }
    const next: string[] = [];
    let removed = false;
    for (const id of picked.value) {
      if (id === optionId) {
        removed = true;
      } else if (id !== NONE_OPTION.id && optionId !== NONE_OPTION.id) {
        next.push(id);
      }
    }
    if (!removed) {
      next.push(optionId);
    }
    picked.value = next;
  }

  function reveal() {
    revealed.value = true;
    scheduleContinue(WRONG_PAUSE);
  }

  watch(speed, () => {
    if (playing.value) {
      play();
    }
  });

  watch(steps, () => {
    stop();
    index.value = 0;
    resetAnswer();
  });

  watch(mode, () => {
    stop();
    resetAnswer();
  });

  onBeforeUnmount(stop);

  return {
    index,
    step,
    isLast,
    playing,
    speed,
    mode,
    pending,
    picked,
    revealed,
    answered,
    correct,
    continueIn,
    continueNow,
    next,
    back,
    jump,
    restart,
    toggle,
    pick,
    submit,
    reveal,
    stop,
  };
}
