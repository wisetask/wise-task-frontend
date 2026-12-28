const CLOSE_ENOUGH = 1e-6;

export function readNumberAnswer(text: string, answers: string[]): string | null {
  const clean = text.trim().replace(/[−–—]/g, "-").replace(",", ".").replace(/\s/g, "");
  if (clean === "∞") {
    return clean;
  }
  const value = Number(clean);
  if (clean === "" || !Number.isFinite(value)) {
    return null;
  }
  const same = answers.find((answer) => Math.abs(Number(answer) - value) < CLOSE_ENOUGH);
  return same ?? String(value);
}
