export interface SpotlightPoint {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function moveSpotlight(card: HTMLElement, event: PointerEvent): SpotlightPoint {
  const box = card.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  card.style.setProperty("--spot-x", x + "px");
  card.style.setProperty("--spot-y", y + "px");
  return { x, y, width: box.width, height: box.height };
}
