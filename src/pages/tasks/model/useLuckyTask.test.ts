// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toListItem } from "./taskList";
import { useLuckyTask } from "./useLuckyTask";

const TASK = toListItem({ id: "1", name: "Мосты", description: "", category: "", isPublic: true });

describe("useLuckyTask", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the picked task", async () => {
    const { roll, rolling, failed } = useLuckyTask(async () => TASK);
    const result = roll();
    expect(rolling.value).toBe(true);
    await vi.runAllTimersAsync();
    expect(await result).toBe(TASK);
    expect(rolling.value).toBe(false);
    expect(failed.value).toBe(false);
  });

  it("counts impatient clicks and picks only once", async () => {
    const pick = vi.fn(async () => TASK);
    const { roll, impatience } = useLuckyTask(pick);
    const first = roll();
    expect(await roll()).toBeNull();
    expect(impatience.value).toBe(1);
    await vi.runAllTimersAsync();
    expect(await first).toBe(TASK);
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it("says when nothing was found", async () => {
    const { roll, failed } = useLuckyTask(async () => null);
    const result = roll();
    await vi.runAllTimersAsync();
    expect(await result).toBeNull();
    expect(failed.value).toBe(true);
  });
});
