import { TWO_COLUMNS_FROM } from "@/shared/config/breakpoints";
import type { UiSegmentedOption } from "@/shared/ui";

export const TASK_TABS: UiSegmentedOption[] = [
  { value: "condition", label: "Условие" },
  { value: "answer", label: "Решение" },
];

export function needsTabs(width: number): boolean {
  return width > 0 && width < TWO_COLUMNS_FROM;
}
