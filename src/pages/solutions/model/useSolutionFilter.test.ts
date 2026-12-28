import { nextTick, ref } from "vue";
import { describe, expect, it } from "vitest";
import { groupSolutions, type SolutionListItem } from "./solutionList";
import { STEP, useSolutionFilter } from "./useSolutionFilter";

function solution(index: number): SolutionListItem {
  return {
    id: "s" + index,
    isCorrect: index % 2 === 0,
    taskId: "t" + index,
    taskName: "Задача " + index,
    category: index < 3 ? "Пути" : "Деревья",
    isGraph: true,
  };
}

function setup(count: number) {
  const items = Array.from({ length: count }, (_, index) => solution(index));
  return useSolutionFilter(ref(groupSolutions(items)));
}

describe("useSolutionFilter", () => {
  it("shows the list in steps", () => {
    const { visible, hasMore, showMore } = setup(STEP + 5);
    expect(visible.value).toHaveLength(STEP);
    showMore();
    expect(visible.value).toHaveLength(STEP + 5);
    expect(hasMore.value).toBe(false);
  });

  it("returns to the first step when the filter changes", async () => {
    const { visible, showMore, query } = setup(STEP * 2);
    showMore();
    query.value = "Задача";
    await nextTick();
    expect(visible.value).toHaveLength(STEP);
  });

  it("filters by state and category", () => {
    const { filter, filtered, pickCategory, searching, foundText } = setup(6);
    pickCategory("Пути");
    expect(filtered.value.map((group) => group.taskId)).toHaveLength(3);
    expect(searching.value).toBe(true);
    filter.value = "solved";
    expect(filtered.value).toHaveLength(2);
    expect(foundText.value).toContain("2 попытки");
    pickCategory("Пути");
    expect(searching.value).toBe(false);
  });
});
