import { describe, expect, it } from "vitest";
import { runBfs, runKruskal, runPrim, type Choice, type Trace } from "@/entities/graph";
import { answerText, canvasAnswer, mistakeText } from "./answerMarks";
import { weightedExample } from "./examples";

function firstChoice(trace: Trace): Choice {
  const choice = trace.steps.find((step) => step.choice !== null)?.choice;
  if (choice === undefined || choice === null) {
    throw new Error("Вопрос не найден");
  }
  return choice;
}

const EDGE = firstChoice(runPrim(weightedExample(), "v1"));
const MANY = firstChoice(runBfs(weightedExample(), "v1"));

describe("canvasAnswer", () => {
  it("marks a wrong edge and then shows the right one", () => {
    const wrong = EDGE.options.find((option) => !EDGE.answers.includes(option.id))?.id ?? "";
    const first = canvasAnswer(EDGE, { picked: [wrong], answered: false, missed: true });
    expect(first).toEqual({ kind: "edge", open: true, marks: { [wrong]: "wrong" } });
    const shown = canvasAnswer(EDGE, { picked: [], answered: true, missed: false });
    expect(shown?.open).toBe(false);
    expect(shown?.marks[EDGE.answers[0]]).toBe("missed");
  });

  it("leaves the canvas alone when the answer is not on the graph", () => {
    const choice = firstChoice(runKruskal(weightedExample()));
    expect(canvasAnswer(choice, { picked: [], answered: false, missed: false })).toBeNull();
  });
});

describe("texts about an answer", () => {
  it("tells what is wrong without giving the answer", () => {
    expect(mistakeText(EDGE, ["other"])).toContain("Попробуйте ещё раз");
    expect(mistakeText(MANY, MANY.answers.slice(1))).toContain("это не всё");
    expect(mistakeText(MANY, MANY.answers.concat("other"))).toContain("лишнее");
    expect(mistakeText(MANY, ["none"])).toContain("Есть и подходящие");
  });

  it("names the right answer", () => {
    expect(answerText(MANY).split(", ")).toHaveLength(MANY.answers.length);
  });
});
