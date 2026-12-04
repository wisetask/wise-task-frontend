// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import {
  CARD_GAP,
  clampStep,
  forgetTour,
  gainedSince,
  isTourSeen,
  markTourSeen,
  placeCard,
  progressText,
  SCREEN_MARGIN,
  shadeRects,
  SPOT_PADDING,
  spotBox,
  tourKey,
  visibleBox,
  waitText,
} from "./tour";
import { CONSTRUCTOR_TOUR, RELATIONS_TOUR, SANDBOX_TOUR, TASK_TOUR } from "./tours";

const SCREEN = { width: 1200, height: 800 };
const CARD = { width: 300, height: 200 };

describe("tour storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("remembers a finished tour and can forget it", () => {
    expect(isTourSeen("sandbox")).toBe(false);
    markTourSeen("sandbox");
    expect(isTourSeen("sandbox")).toBe(true);
    expect(window.localStorage.getItem(tourKey("sandbox"))).toBe("seen");
    forgetTour("sandbox");
    expect(isTourSeen("sandbox")).toBe(false);
  });
});

describe("steps", () => {
  it("keeps the step index inside the tour", () => {
    expect(clampStep(-1, 5)).toBe(0);
    expect(clampStep(7, 5)).toBe(4);
    expect(clampStep(2, 5)).toBe(2);
    expect(clampStep(3, 0)).toBe(0);
    expect(progressText(1, 5)).toBe("2 из 5");
  });

  it("adds padding around the target", () => {
    expect(spotBox({ top: 100, left: 50, width: 40, height: 20 })).toEqual({
      top: 100 - SPOT_PADDING,
      left: 50 - SPOT_PADDING,
      width: 40 + SPOT_PADDING * 2,
      height: 20 + SPOT_PADDING * 2,
    });
  });

  it("checks that the target is on the screen", () => {
    expect(visibleBox({ top: 10, left: 10, width: 50, height: 50 }, SCREEN)).toBe(true);
    expect(visibleBox({ top: 900, left: 10, width: 50, height: 50 }, SCREEN)).toBe(false);
    expect(visibleBox({ top: 10, left: 10, width: 0, height: 0 }, SCREEN)).toBe(false);
  });

  it("has unique titles in every tour", () => {
    const tours = [SANDBOX_TOUR, TASK_TOUR, CONSTRUCTOR_TOUR, RELATIONS_TOUR];
    for (const tour of tours) {
      const titles = new Set<string>();
      for (const step of tour) {
        titles.add(step.title);
      }
      expect(titles.size).toBe(tour.length);
    }
  });
});

describe("placeCard", () => {
  it("puts the card on the preferred side when it fits", () => {
    const spot = { top: 300, left: 100, width: 60, height: 200 };
    const place = placeCard(spot, CARD, SCREEN, "right");
    expect(place.side).toBe("right");
    expect(place.left).toBe(100 + 60 + CARD_GAP);
    expect(place.top).toBe(300);
  });

  it("moves to another side when the preferred one does not fit", () => {
    const spot = { top: 300, left: 1000, width: 150, height: 100 };
    const place = placeCard(spot, CARD, SCREEN, "right");
    expect(place.side).toBe("bottom");
  });

  it("centers the card without a target", () => {
    const place = placeCard(null, CARD, SCREEN, "right");
    expect(place.side).toBe("center");
    expect(place.left).toBe(450);
    expect(place.top).toBe(300);
  });

  it("keeps the card inside a huge target", () => {
    const spot = { top: 0, left: 0, width: 1200, height: 800 };
    const place = placeCard(spot, CARD, SCREEN, "left");
    expect(place.side).toBe("center");
    expect(place.top).toBeLessThanOrEqual(SCREEN.height - CARD.height - SCREEN_MARGIN);
    expect(place.left).toBeGreaterThanOrEqual(SCREEN_MARGIN);
  });
});

describe("steps that wait for the user", () => {
  it("counts only what happened after the step started", () => {
    const wait = { key: "vertices", count: 2 };
    expect(gainedSince({ vertices: 5 }, wait, 5)).toBe(0);
    expect(gainedSince({ vertices: 6 }, wait, 5)).toBe(1);
    expect(gainedSince({ vertices: 9 }, wait, 5)).toBe(2);
    expect(gainedSince({ vertices: 3 }, wait, 5)).toBe(0);
    expect(gainedSince({}, wait, 0)).toBe(0);
  });

  it("describes the progress", () => {
    expect(waitText(1, 2)).toBe("Сделано 1 из 2");
    expect(waitText(0, 1)).toBe("Жду, пока вы это сделаете");
    expect(waitText(2, 2)).toBe("Получилось!");
  });

  it("shades everything around the spot and leaves the spot open", () => {
    const rects = shadeRects({ top: 100, left: 200, width: 300, height: 400 }, SCREEN);
    expect(rects[0]).toEqual({ top: 0, left: 0, width: 1200, height: 100 });
    expect(rects[1]).toEqual({ top: 500, left: 0, width: 1200, height: 300 });
    expect(rects[2]).toEqual({ top: 100, left: 0, width: 200, height: 400 });
    expect(rects[3]).toEqual({ top: 100, left: 500, width: 700, height: 400 });
  });
});
