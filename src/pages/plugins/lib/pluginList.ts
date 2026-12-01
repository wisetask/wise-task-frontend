import type { ApolloError } from "@apollo/client/core";
import type { UiSegmentedOption } from "@/shared/ui";
import type { AdminPlugin } from "./pluginForm";

export interface PluginFilter {
  text: string;
  type: string;
  status: string;
}

export interface TestRow {
  index: number;
  result: string;
  expected: string;
  same: boolean;
  time: string;
}

export interface BackendTestResult {
  result: string;
  originalResult: string;
  timeResult: number;
  originalTimeResult: number;
}

export const TYPE_FILTER_OPTIONS: UiSegmentedOption[] = [
  { value: "all", label: "Все" },
  { value: "GRAPH_PROPERTY", label: "Свойства" },
  { value: "GRAPH_CHARACTERISTIC", label: "Числа" },
  { value: "GRAPH_NEW_GRAPH", label: "Новые графы" },
];

export const STATUS_FILTER_OPTIONS: UiSegmentedOption[] = [
  { value: "all", label: "Все" },
  { value: "waiting", label: "Ждут одобрения" },
  { value: "valid", label: "Одобрены" },
  { value: "mine", label: "Мои" },
];

export function emptyFilter(): PluginFilter {
  return { text: "", type: "all", status: "all" };
}

function matchesText(plugin: AdminPlugin, text: string): boolean {
  const needle = text.trim().toLowerCase();
  if (needle === "") {
    return true;
  }
  const fields = [plugin.name, plugin.description, plugin.category, plugin.author];
  for (const field of fields) {
    if (field.toLowerCase().includes(needle)) {
      return true;
    }
  }
  return false;
}

export function canManage(plugin: AdminPlugin, userId: string, isAdmin: boolean): boolean {
  if (isAdmin) {
    return true;
  }
  return userId !== "" && plugin.authorId === userId;
}

export function filterPlugins(
  plugins: AdminPlugin[],
  filter: PluginFilter,
  userId: string,
): AdminPlugin[] {
  const result: AdminPlugin[] = [];
  for (const plugin of plugins) {
    if (filter.type !== "all" && plugin.pluginType !== filter.type) {
      continue;
    }
    if (filter.status === "valid" && !plugin.isValid) {
      continue;
    }
    if (filter.status === "waiting" && plugin.isValid) {
      continue;
    }
    if (filter.status === "mine" && (userId === "" || plugin.authorId !== userId)) {
      continue;
    }
    if (!matchesText(plugin, filter.text)) {
      continue;
    }
    result.push(plugin);
  }
  return result;
}

export function sortPlugins(plugins: AdminPlugin[]): AdminPlugin[] {
  const copy = plugins.slice();
  copy.sort((first, second) => {
    if (first.isValid !== second.isValid) {
      return first.isValid ? 1 : -1;
    }
    return first.name.localeCompare(second.name, "ru");
  });
  return copy;
}

export function waitingCount(plugins: AdminPlugin[]): number {
  let count = 0;
  for (const plugin of plugins) {
    if (!plugin.isValid) {
      count = count + 1;
    }
  }
  return count;
}

export function pluginErrorMessage(error: unknown, action: string): string {
  if (error === null || error === undefined) {
    return "";
  }
  const apolloError = error as ApolloError;
  if (apolloError.networkError) {
    return "Нет связи с сервером. Попробуйте ещё раз.";
  }
  const graphqlErrors = apolloError.graphQLErrors;
  if (!graphqlErrors || graphqlErrors.length === 0) {
    return "Не получилось " + action + ". Попробуйте позже.";
  }
  const first = graphqlErrors[0];
  const classification = first.extensions?.classification;
  if (classification === "UNAUTHORIZED") {
    return "Сессия закончилась. Войдите снова.";
  }
  if (classification === "FORBIDDEN") {
    return "Нет прав: менять можно только свои плагины, одобряет администратор.";
  }
  if (first.message) {
    return "Не получилось " + action + ": " + first.message;
  }
  return "Не получилось " + action + ". Попробуйте позже.";
}

export function nanosToMs(nanos: number): string {
  const ms = nanos / 1000000;
  if (ms < 10) {
    return ms.toFixed(1) + " мс";
  }
  return Math.round(ms) + " мс";
}

function timeText(time: number, original: number): string {
  if (original <= 0) {
    return nanosToMs(time);
  }
  const ratio = time / original;
  return nanosToMs(time) + " (эталон " + nanosToMs(original) + ", ×" + ratio.toFixed(1) + ")";
}

export function canCheckImplementation(pluginType: string): boolean {
  return pluginType === "GRAPH_PROPERTY" || pluginType === "GRAPH_CHARACTERISTIC";
}

export function testRows(results: BackendTestResult[]): TestRow[] {
  const rows: TestRow[] = [];
  for (let i = 0; i < results.length; i++) {
    const item = results[i];
    rows.push({
      index: i + 1,
      result: item.result,
      expected: item.originalResult,
      same: item.result === item.originalResult,
      time: timeText(item.timeResult, item.originalTimeResult),
    });
  }
  return rows;
}

export function passedText(rows: TestRow[]): string {
  let passed = 0;
  for (const row of rows) {
    if (row.same) {
      passed = passed + 1;
    }
  }
  return "Совпало на " + passed + " из " + rows.length + " тестовых графов";
}
