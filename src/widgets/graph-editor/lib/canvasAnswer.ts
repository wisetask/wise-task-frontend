export type AnswerMark = "chosen" | "right" | "wrong" | "missed";

export interface CanvasAnswer {
  kind: "vertex" | "edge";
  open: boolean;
  marks: Record<string, AnswerMark>;
}
