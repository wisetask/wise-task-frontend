import { describe, expect, it } from "vitest";
import { needsTabs } from "./taskTabs";

describe("task tabs", () => {
  it("are needed only when two columns do not fit", () => {
    expect(needsTabs(0)).toBe(false);
    expect(needsTabs(1050)).toBe(false);
    expect(needsTabs(390)).toBe(true);
  });
});
