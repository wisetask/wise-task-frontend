const SIDE_START = 200;
const SIDE_STEP = 40;
const SIDE_LIMIT = 600;

export function staggerDelay(index: number, step: number, start = 0): string {
  return start + index * step + "ms";
}

export function sideStaggerDelay(index: number): string {
  return SIDE_START + Math.min(index * SIDE_STEP, SIDE_LIMIT) + "ms";
}
