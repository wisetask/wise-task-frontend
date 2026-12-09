import { describe, expect, it } from "vitest";
import { groupByTask, solvedCount, type UserSolution } from "./taskAttempts";

function solution(id: string, taskId: string, isCorrect: boolean): UserSolution {
  return {
    id: id,
    isCorrect: isCorrect,
    taskId: taskId,
    taskName: "Задача " + taskId,
    category: "Деревья",
  };
}

describe("groupByTask", () => {
  it("puts attempts of one task together and numbers them", () => {
    const groups = groupByTask([
      solution("s1", "t1", false),
      solution("s2", "t2", true),
      solution("s3", "t1", true),
    ]);
    expect(groups.length).toBe(2);
    expect(groups[0].taskName).toBe("Задача t1");
    expect(groups[0].attempts).toEqual([
      { id: "s1", number: 1, isCorrect: false },
      { id: "s3", number: 2, isCorrect: true },
    ]);
    expect(groups[0].isSolved).toBe(true);
    expect(groups[1].attempts.length).toBe(1);
  });

  it("counts tasks with at least one correct attempt", () => {
    const groups = groupByTask([
      solution("s1", "t1", false),
      solution("s2", "t2", true),
      solution("s3", "t3", false),
    ]);
    expect(solvedCount(groups)).toBe(1);
    expect(solvedCount([])).toBe(0);
  });
});
