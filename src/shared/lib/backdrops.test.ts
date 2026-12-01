// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { areBackdropsOn, backdropsAllowed, parseBackdropsOn, setBackdropsOn } from "./backdrops";
import { setMotionOff } from "./motion";

describe("backdrops", () => {
  it("are off unless turned on", () => {
    expect(parseBackdropsOn("on")).toBe(true);
    expect(parseBackdropsOn("off")).toBe(false);
    expect(parseBackdropsOn(null)).toBe(false);
    expect(areBackdropsOn()).toBe(false);
    expect(backdropsAllowed()).toBe(false);
  });

  it("turn on, save the choice and stay off in calm mode", () => {
    setMotionOff(false);
    setBackdropsOn(true);
    expect(backdropsAllowed()).toBe(true);
    expect(window.localStorage.getItem("wisetask.backdrops")).toBe("on");
    expect(document.documentElement.dataset.backdrops).toBe("on");
    setMotionOff(true);
    expect(backdropsAllowed()).toBe(false);
    setMotionOff(false);
    setBackdropsOn(false);
    expect(backdropsAllowed()).toBe(false);
  });
});
