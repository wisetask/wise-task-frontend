import { onBeforeUnmount, ref } from "vue";

const DRAG_THRESHOLD = 3;

interface PointerDragCallbacks {
  onStart?: () => void;
  onMove: (event: PointerEvent, dx: number, dy: number) => void;
  onEnd?: () => void;
  onCancel?: () => void;
}

export function usePointerDrag(callbacks: PointerDragCallbacks) {
  const isDragging = ref(false);

  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let hasMoved = false;
  let skipNextClick = false;
  let pointerId: number | undefined;

  function isOtherPointer(event: Event): boolean {
    const id = "pointerId" in event ? event.pointerId : undefined;
    return id !== undefined && pointerId !== undefined && id !== pointerId;
  }

  function begin(event: PointerEvent) {
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    lastX = event.clientX;
    lastY = event.clientY;
    hasMoved = false;
    skipNextClick = false;
    isDragging.value = true;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    window.addEventListener("blur", finish);
  }

  function onPointerMove(event: PointerEvent) {
    if (isOtherPointer(event)) {
      return;
    }
    if (!hasMoved) {
      const farX = Math.abs(event.clientX - startX) >= DRAG_THRESHOLD;
      const farY = Math.abs(event.clientY - startY) >= DRAG_THRESHOLD;
      if (!farX && !farY) {
        return;
      }
      hasMoved = true;
      if (callbacks.onStart) {
        callbacks.onStart();
      }
    }
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    callbacks.onMove(event, dx, dy);
  }

  function onPointerEnd(event: Event) {
    if (!isOtherPointer(event)) {
      finish();
    }
  }

  function cancel() {
    if (isDragging.value) {
      stop();
      callbacks.onCancel?.();
    }
  }

  function finish() {
    if (hasMoved) {
      skipNextClick = true;
    }
    stop();
    if (callbacks.onEnd) {
      callbacks.onEnd();
    }
  }

  function stop() {
    hasMoved = false;
    isDragging.value = false;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerEnd);
    window.removeEventListener("pointercancel", onPointerEnd);
    window.removeEventListener("blur", finish);
  }

  function consumeClick(): boolean {
    if (skipNextClick) {
      skipNextClick = false;
      return true;
    }
    return false;
  }

  onBeforeUnmount(() => {
    finish();
  });

  return {
    isDragging: isDragging,
    begin: begin,
    cancel: cancel,
    consumeClick: consumeClick,
  };
}
