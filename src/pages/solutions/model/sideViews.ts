import type { SolutionListItem } from "./solutionList";

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export interface StarLeaf {
  x: number;
  y: number;
  isCorrect: boolean;
}

export function starLeaves(
  attempts: { isCorrect: boolean }[],
  center: number,
  radius: number,
): StarLeaf[] {
  const leaves: StarLeaf[] = [];
  for (let index = 0; index < attempts.length; index++) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * index) / attempts.length;
    leaves.push({
      x: round(center + Math.cos(angle) * radius),
      y: round(center + Math.sin(angle) * radius),
      isCorrect: attempts[index].isCorrect,
    });
  }
  return leaves;
}

export interface FeedItem {
  id: string;
  taskName: string;
  isCorrect: boolean;
}

export function recentFeed(items: SolutionListItem[], limit: number): FeedItem[] {
  const result: FeedItem[] = [];
  for (let index = items.length - 1; index >= 0 && result.length < limit; index--) {
    result.push({
      id: items[index].id,
      taskName: items[index].taskName,
      isCorrect: items[index].isCorrect,
    });
  }
  return result;
}
