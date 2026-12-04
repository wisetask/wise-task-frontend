import { describe, expect, it } from "vitest";
import type { SolutionListItem } from "./solutionList";
import { recentFeed, starLeaves } from "./sideViews";

function solution(
  id: string,
  taskId: string,
  category: string,
  isCorrect: boolean,
): SolutionListItem {
  return {
    id: id,
    taskId: taskId,
    taskName: "Задача " + taskId,
    category: category,
    isCorrect: isCorrect,
    isGraph: true,
  };
}

describe("side views", () => {
  it("puts the attempts around the task like a star", () => {
    const leaves = starLeaves(
      [{ isCorrect: false }, { isCorrect: true }, { isCorrect: false }, { isCorrect: false }],
      30,
      20,
    );
    expect(leaves.length).toBe(4);
    expect(leaves[0]).toEqual({ x: 30, y: 10, isCorrect: false });
    expect(leaves[1]).toEqual({ x: 50, y: 30, isCorrect: true });
    expect(leaves[2]).toEqual({ x: 30, y: 50, isCorrect: false });
    expect(starLeaves([], 30, 20)).toEqual([]);
  });

  it("lists the latest attempts first", () => {
    const feed = recentFeed(
      [
        solution("s1", "t1", "", false),
        solution("s2", "t2", "", true),
        solution("s3", "t1", "", true),
      ],
      2,
    );
    expect(feed).toEqual([
      { id: "s3", taskName: "Задача t1", isCorrect: true },
      { id: "s2", taskName: "Задача t2", isCorrect: true },
    ]);
  });
});
