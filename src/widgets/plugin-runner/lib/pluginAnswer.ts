import type { PluginType } from "@/features/task-conditions";

export type AnswerTone = "yes" | "no" | "value" | "empty";

export interface PluginAnswer {
  text: string;
  tone: AnswerTone;
}

export function pluginAnswer(pluginType: PluginType, answers: (string | null)[]): PluginAnswer {
  const raw = answers.length > 0 ? answers[0] : null;
  if (raw === null || raw.trim() === "") {
    return { text: "Плагин ничего не вернул.", tone: "empty" };
  }
  const value = raw.trim();
  if (pluginType === "GRAPH_CHARACTERISTIC") {
    return { text: "Значение: " + value, tone: "value" };
  }
  if (value === "true") {
    if (pluginType === "GRAPH_NEW_GRAPH") {
      return { text: "Новый граф подходит.", tone: "yes" };
    }
    return { text: "Свойство выполняется.", tone: "yes" };
  }
  if (value === "false") {
    if (pluginType === "GRAPH_NEW_GRAPH") {
      return { text: "Новый граф не подходит.", tone: "no" };
    }
    return { text: "Свойство не выполняется.", tone: "no" };
  }
  return { text: "Ответ плагина: " + value, tone: "value" };
}
