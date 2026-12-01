import { describe, expect, it } from "vitest";
import { initialTheme, nextTheme, parseTheme, toggleTitle } from "./theme";

describe("theme", () => {
  it("accepts only known themes", () => {
    expect(parseTheme("day")).toBe("day");
    expect(parseTheme("night")).toBe("night");
    expect(parseTheme("dark")).toBeNull();
    expect(parseTheme(null)).toBeNull();
    expect(parseTheme(undefined)).toBeNull();
  });

  it("uses the saved theme", () => {
    expect(initialTheme("day")).toBe("day");
    expect(initialTheme("night")).toBe("night");
  });

  it("starts with the day theme when nothing is saved, whatever the system says", () => {
    expect(initialTheme(null)).toBe("day");
    expect(initialTheme("что-то")).toBe("day");
  });

  it("switches between day and night", () => {
    expect(nextTheme("day")).toBe("night");
    expect(nextTheme("night")).toBe("day");
    expect(toggleTitle("day")).toBe("Включить ночную тему");
    expect(toggleTitle("night")).toBe("Включить дневную тему");
  });
});
