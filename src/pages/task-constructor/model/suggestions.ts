export const CATEGORY_IDEAS = [
  "Деревья",
  "Раскраска",
  "Пути",
  "Связность",
  "Эйлеровы графы",
  "Паросочетания",
  "Планарность",
];

export function categoryIdeas(current: string): string[] {
  const text = current.trim().toLocaleLowerCase("ru");
  const ideas: string[] = [];
  for (const idea of CATEGORY_IDEAS) {
    const lower = idea.toLocaleLowerCase("ru");
    if (lower === text) {
      continue;
    }
    if (text === "" || lower.startsWith(text)) {
      ideas.push(idea);
    }
  }
  return ideas;
}
