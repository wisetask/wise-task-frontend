import type { TaskAst } from "@/entities/combinatorics";

const COMB_DRAFT_KEY = "wisetask.comb.constructor.draft.v1";

export function loadCombDraft(): TaskAst | null {
  try {
    const raw = window.localStorage.getItem(COMB_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TaskAst>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.sourceSet ||
      !parsed.verifier ||
      !parsed.metadata
    ) {
      return null;
    }
    return parsed as TaskAst;
  } catch {
    return null;
  }
}

export function saveCombDraft(task: TaskAst): boolean {
  try {
    window.localStorage.setItem(COMB_DRAFT_KEY, JSON.stringify(task));
    return true;
  } catch {
    return false;
  }
}

export function clearCombDraft(): void {
  try {
    window.localStorage.removeItem(COMB_DRAFT_KEY);
  } catch {
    // ignore
  }
}
