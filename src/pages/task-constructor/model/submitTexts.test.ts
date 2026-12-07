import { describe, expect, it } from "vitest";
import { submitTexts } from "./submitTexts";

describe("submit texts", () => {
  it("talks about creating a new task", () => {
    const texts = submitTexts(false);
    expect(texts.button).toBe("Создать задачу");
    expect(texts.problemsTitle).toBe("Чтобы создать задачу, осталось:");
  });

  it("talks about saving changes of an existing task", () => {
    const texts = submitTexts(true);
    expect(texts.button).toBe("Сохранить изменения");
    expect(texts.problemsTitle).toBe("Чтобы сохранить задачу, осталось:");
    expect(texts.savedNote).toContain("Сохранить изменения");
  });
});
