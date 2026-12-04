export interface TaskLink {
  id: string;
  name: string;
}

export function pickNextTask(
  items: TaskLink[],
  currentId: string,
  random: number,
): TaskLink | null {
  const others: TaskLink[] = [];
  for (const item of items) {
    if (item.id !== currentId) {
      others.push(item);
    }
  }
  if (others.length === 0) {
    return null;
  }
  const index = Math.min(Math.floor(random * others.length), others.length - 1);
  return others[index];
}
