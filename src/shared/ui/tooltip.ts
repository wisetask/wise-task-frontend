export type UiTooltipSide = "top" | "bottom" | "left" | "right";

export interface TooltipBounds {
  left: number;
  right: number;
}

const EDGE_GAP = 8;

export function tooltipShift(left: number, right: number, bounds: TooltipBounds): number {
  let shift = 0;
  if (right > bounds.right - EDGE_GAP) {
    shift = bounds.right - EDGE_GAP - right;
  }
  if (left + shift < bounds.left + EDGE_GAP) {
    shift = bounds.left + EDGE_GAP - left;
  }
  return shift;
}

export function visibleBounds(element: Element): TooltipBounds {
  let left = 0;
  let right = document.documentElement.clientWidth;
  let parent = element.parentElement;
  while (parent !== null && parent !== document.body) {
    if (getComputedStyle(parent).overflowX !== "visible") {
      const rect = parent.getBoundingClientRect();
      left = Math.max(left, rect.left);
      right = Math.min(right, rect.right);
    }
    parent = parent.parentElement;
  }
  return { left: left, right: right };
}
