import { describe, expect, it } from "vitest";
import { pickNextTask } from "./nextTask";

describe("next task", () => {
  it("never offers the same task again", () => {
    const items = [
      { id: "1", name: "a" },
      { id: "2", name: "b" },
      { id: "3", name: "c" },
    ];
    expect(pickNextTask(items, "1", 0)).toEqual({ id: "2", name: "b" });
    expect(pickNextTask(items, "1", 0.99)).toEqual({ id: "3", name: "c" });
    expect(pickNextTask([{ id: "1", name: "a" }], "1", 0.5)).toBeNull();
  });
});
