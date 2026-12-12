export function addNewById<T extends { id: string }>(list: T[], more: T[]): T[] {
  const known: Record<string, boolean> = {};
  const result: T[] = [];
  for (const item of list) {
    known[item.id] = true;
    result.push(item);
  }
  for (const item of more) {
    if (!known[item.id]) {
      known[item.id] = true;
      result.push(item);
    }
  }
  return result;
}
