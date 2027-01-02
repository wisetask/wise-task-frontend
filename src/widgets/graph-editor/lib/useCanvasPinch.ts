import { onBeforeUnmount } from "vue";
import type { Point } from "./geometry";

interface PinchCallbacks {
  onStart: () => void;
  onPinch: (center: Point, factor: number, dx: number, dy: number) => void;
}

function middleOf([first, second]: Point[]): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

function gapOf([first, second]: Point[]): number {
  return Math.max(1, Math.hypot(first.x - second.x, first.y - second.y));
}

export function useCanvasPinch(callbacks: PinchCallbacks) {
  const touches = new Map<number, Point>();
  let pinched = false;

  function firstTwo(): Point[] {
    return [...touches.values()].slice(0, 2);
  }

  function onPointerMove(event: PointerEvent) {
    if (!touches.has(event.pointerId)) {
      return;
    }
    const before = firstTwo();
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.size < 2) {
      return;
    }
    const after = firstTwo();
    const from = middleOf(before);
    const to = middleOf(after);
    callbacks.onPinch(to, gapOf(after) / gapOf(before), to.x - from.x, to.y - from.y);
  }

  function forget() {
    touches.clear();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
  }

  function onPointerUp(event: PointerEvent) {
    touches.delete(event.pointerId);
    if (touches.size === 0) {
      forget();
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      pinched = false;
      return;
    }
    if (event.isPrimary) {
      forget();
      pinched = false;
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
    }
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (event.isPrimary) {
      return;
    }
    event.stopPropagation();
    if (!pinched) {
      pinched = true;
      callbacks.onStart();
    }
  }

  function onClick(event: MouseEvent) {
    if (pinched) {
      pinched = false;
      event.stopPropagation();
    }
  }

  onBeforeUnmount(forget);

  return { onPointerDown, onClick };
}
