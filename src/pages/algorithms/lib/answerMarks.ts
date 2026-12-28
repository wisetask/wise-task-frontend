import { compareNames, isRightAnswer, NONE_OPTION, type Choice } from "@/entities/graph";
import type { AnswerMark, CanvasAnswer } from "@/widgets/graph-editor";

export interface AnswerState {
  picked: string[];
  answered: boolean;
  missed: boolean;
}

function markOf(choice: Choice, id: string, { answered, missed }: AnswerState): AnswerMark {
  if (!answered) {
    return missed && !choice.multiple ? "wrong" : "chosen";
  }
  return choice.answers.includes(id) ? "right" : "wrong";
}

export function canvasAnswer(choice: Choice | null, state: AnswerState): CanvasAnswer | null {
  if (choice === null || (choice.kind !== "vertices" && choice.kind !== "edges")) {
    return null;
  }
  const marks: Record<string, AnswerMark> = {};
  if (state.answered && !isRightAnswer(choice, state.picked)) {
    for (const id of choice.answers) {
      marks[id] = "missed";
    }
  }
  for (const id of state.picked) {
    marks[id] = markOf(choice, id, state);
  }
  return {
    kind: choice.kind === "vertices" ? "vertex" : "edge",
    open: !state.answered,
    marks,
  };
}

export function mistakeText(choice: Choice, picked: string[]): string {
  if (!choice.multiple) {
    return "Не то. Попробуйте ещё раз.";
  }
  if (picked.includes(NONE_OPTION.id)) {
    return "Есть и подходящие. Попробуйте ещё раз.";
  }
  if (choice.answers.includes(NONE_OPTION.id)) {
    return "Отмечено лишнее. Попробуйте ещё раз.";
  }
  const hasExtra = picked.some((id) => !choice.answers.includes(id));
  const hasLost = choice.answers.some((id) => !picked.includes(id));
  if (hasExtra && hasLost) {
    return "Отмечено лишнее, и чего-то не хватает. Попробуйте ещё раз.";
  }
  return hasExtra
    ? "Отмечено лишнее. Попробуйте ещё раз."
    : "Пока верно, но это не всё. Попробуйте ещё раз.";
}

export function answerText(choice: Choice): string {
  return choice.options
    .filter((option) => choice.answers.includes(option.id))
    .map((option) => option.label)
    .sort(compareNames)
    .join(", ");
}
