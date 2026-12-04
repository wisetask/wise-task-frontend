export type TourSide = "right" | "left" | "bottom" | "top" | "center";

export interface TourWait {
  key: string;
  count: number;
}

export interface TourStep {
  target: string;
  title: string;
  text: string;
  side?: TourSide;
  waitFor?: TourWait;
}

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface CardPlace {
  top: number;
  left: number;
  side: TourSide;
}

export const TOUR_PREFIX = "wisetask.tour.";
export const SPOT_PADDING = 8;
export const CARD_GAP = 16;
export const SCREEN_MARGIN = 12;

export function tourKey(id: string): string {
  return TOUR_PREFIX + id;
}

export function isTourSeen(id: string): boolean {
  try {
    return window.localStorage.getItem(tourKey(id)) === "seen";
  } catch {
    return false;
  }
}

export function markTourSeen(id: string) {
  try {
    window.localStorage.setItem(tourKey(id), "seen");
  } catch {
    return;
  }
}

export function forgetTour(id: string) {
  try {
    window.localStorage.removeItem(tourKey(id));
  } catch {
    return;
  }
}

export function clampStep(index: number, count: number): number {
  if (count <= 0) {
    return 0;
  }
  if (index < 0) {
    return 0;
  }
  if (index > count - 1) {
    return count - 1;
  }
  return index;
}

export function progressText(index: number, count: number): string {
  return index + 1 + " из " + count;
}

export function spotBox(target: Box): Box {
  return {
    top: target.top - SPOT_PADDING,
    left: target.left - SPOT_PADDING,
    width: target.width + SPOT_PADDING * 2,
    height: target.height + SPOT_PADDING * 2,
  };
}

function clamp(value: number, low: number, high: number): number {
  if (high < low) {
    return low;
  }
  return Math.min(Math.max(value, low), high);
}

function placeOnSide(spot: Box, card: Size, side: TourSide): CardPlace {
  if (side === "right") {
    return {
      top: spot.top + spot.height / 2 - card.height / 2,
      left: spot.left + spot.width + CARD_GAP,
      side: side,
    };
  }
  if (side === "left") {
    return {
      top: spot.top + spot.height / 2 - card.height / 2,
      left: spot.left - CARD_GAP - card.width,
      side: side,
    };
  }
  if (side === "bottom") {
    return {
      top: spot.top + spot.height + CARD_GAP,
      left: spot.left + spot.width / 2 - card.width / 2,
      side: side,
    };
  }
  return {
    top: spot.top - CARD_GAP - card.height,
    left: spot.left + spot.width / 2 - card.width / 2,
    side: "top",
  };
}

function fitsOnScreen(place: CardPlace, card: Size, screen: Size): boolean {
  if (place.side === "right" || place.side === "left") {
    return place.left >= SCREEN_MARGIN && place.left + card.width <= screen.width - SCREEN_MARGIN;
  }
  return place.top >= SCREEN_MARGIN && place.top + card.height <= screen.height - SCREEN_MARGIN;
}

function clampToScreen(place: CardPlace, card: Size, screen: Size): CardPlace {
  return {
    top: clamp(place.top, SCREEN_MARGIN, screen.height - card.height - SCREEN_MARGIN),
    left: clamp(place.left, SCREEN_MARGIN, screen.width - card.width - SCREEN_MARGIN),
    side: place.side,
  };
}

export function centerPlace(card: Size, screen: Size): CardPlace {
  return clampToScreen(
    {
      top: screen.height / 2 - card.height / 2,
      left: screen.width / 2 - card.width / 2,
      side: "center",
    },
    card,
    screen,
  );
}

export function placeCard(
  spot: Box | null,
  card: Size,
  screen: Size,
  preferred: TourSide,
): CardPlace {
  if (spot === null || preferred === "center") {
    return centerPlace(card, screen);
  }
  const order: TourSide[] = [preferred];
  const all: TourSide[] = ["right", "bottom", "left", "top"];
  for (const side of all) {
    if (!order.includes(side)) {
      order.push(side);
    }
  }
  for (const side of order) {
    const place = placeOnSide(spot, card, side);
    if (fitsOnScreen(place, card, screen)) {
      return clampToScreen(place, card, screen);
    }
  }
  const inside: CardPlace = {
    top: spot.top + spot.height - card.height - CARD_GAP * 2,
    left: spot.left + spot.width / 2 - card.width / 2,
    side: "center",
  };
  return clampToScreen(inside, card, screen);
}

export function visibleBox(box: Box, screen: Size): boolean {
  return (
    box.width > 0 &&
    box.height > 0 &&
    box.top < screen.height &&
    box.left < screen.width &&
    box.top + box.height > 0 &&
    box.left + box.width > 0
  );
}

export function progressValue(progress: Record<string, number>, key: string): number {
  const value = progress[key];
  if (value === undefined) {
    return 0;
  }
  return value;
}

export function gainedSince(
  progress: Record<string, number>,
  wait: TourWait,
  baseline: number,
): number {
  const gained = progressValue(progress, wait.key) - baseline;
  if (gained < 0) {
    return 0;
  }
  if (gained > wait.count) {
    return wait.count;
  }
  return gained;
}

export function waitText(gained: number, count: number): string {
  if (gained >= count) {
    return "Получилось!";
  }
  if (count === 1) {
    return "Жду, пока вы это сделаете";
  }
  return "Сделано " + gained + " из " + count;
}

export function shadeRects(spot: Box, screen: Size): Box[] {
  const top = Math.max(spot.top, 0);
  const bottom = Math.min(spot.top + spot.height, screen.height);
  const left = Math.max(spot.left, 0);
  const right = Math.min(spot.left + spot.width, screen.width);
  return [
    { top: 0, left: 0, width: screen.width, height: top },
    { top: bottom, left: 0, width: screen.width, height: Math.max(screen.height - bottom, 0) },
    { top: top, left: 0, width: left, height: Math.max(bottom - top, 0) },
    {
      top: top,
      left: right,
      width: Math.max(screen.width - right, 0),
      height: Math.max(bottom - top, 0),
    },
  ];
}
