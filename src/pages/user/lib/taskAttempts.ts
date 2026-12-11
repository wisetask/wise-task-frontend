export interface UserSolution {
  id: string;
  isCorrect: boolean;
  taskId: string;
  taskName: string;
  category: string;
}

export interface Attempt {
  id: string;
  number: number;
  isCorrect: boolean;
}

export interface TaskAttempts {
  taskId: string;
  taskName: string;
  category: string;
  isSolved: boolean;
  attempts: Attempt[];
}

export function groupByTask(solutions: UserSolution[]): TaskAttempts[] {
  const groups: TaskAttempts[] = [];
  for (const solution of solutions) {
    let group = groups.find((item) => item.taskId === solution.taskId);
    if (group === undefined) {
      group = {
        taskId: solution.taskId,
        taskName: solution.taskName,
        category: solution.category,
        isSolved: false,
        attempts: [],
      };
      groups.push(group);
    }
    group.attempts.push({
      id: solution.id,
      number: group.attempts.length + 1,
      isCorrect: solution.isCorrect,
    });
    if (solution.isCorrect) {
      group.isSolved = true;
    }
  }
  return groups;
}

export function solvedCount(groups: TaskAttempts[]): number {
  let count = 0;
  for (const group of groups) {
    if (group.isSolved) {
      count += 1;
    }
  }
  return count;
}
