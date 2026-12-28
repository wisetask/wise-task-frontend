import type { Graph } from "../model/types";

export interface ChoiceOption {
  id: string;
  label: string;
}

export type AnswerKind = "options" | "vertices" | "edges" | "number";

export interface Choice {
  kind: AnswerKind;
  question: string;
  options: ChoiceOption[];
  answers: string[];
  multiple: boolean;
  why: string;
  fixed: string[];
}

export interface ChoiceExtra {
  kind?: AnswerKind;
  fixed?: string[];
}

export const NONE_OPTION: ChoiceOption = { id: "none", label: "Никакие" };

export interface TableRow {
  id: string;
  cells: string[];
  changed: boolean;
  done: boolean;
  focus?: number;
}

export interface TraceStep {
  current: string | null;
  visited: string[];
  frontier: string[];
  treeEdges: string[];
  activeEdge: string | null;
  labels: Record<string, string>;
  edgeLabels: Record<string, string>;
  groups: Record<string, number>;
  structureTitle: string;
  structure: string[];
  note: string;
  line: number;
  tableHead: string[];
  table: TableRow[];
  result: string;
  choice: Choice | null;
}

export interface Trace {
  steps: TraceStep[];
  error: string;
}

export interface Recorder {
  graph: Graph;
  steps: TraceStep[];
  visited: string[];
  frontier: string[];
  treeEdges: string[];
  labels: Record<string, string>;
  edgeLabels: Record<string, string>;
  groups: Record<string, number>;
  structureTitle: string;
  structure: string[];
  tableHead: string[];
  table: TableRow[];
  result: string;
}

export interface SnapOptions {
  line: number;
  note: string;
  current?: string | null;
  activeEdge?: string | null;
  choice?: Choice | null;
}

export function createRecorder(graph: Graph, structureTitle: string): Recorder {
  return {
    graph: graph,
    steps: [],
    visited: [],
    frontier: [],
    treeEdges: [],
    labels: {},
    edgeLabels: {},
    groups: {},
    structureTitle: structureTitle,
    structure: [],
    tableHead: [],
    table: [],
    result: "",
  };
}

function copyTable(table: TableRow[]): TableRow[] {
  return table.map((row) => ({ ...row, cells: row.cells.slice() }));
}

export function snap(recorder: Recorder, options: SnapOptions) {
  recorder.steps.push({
    current: options.current ?? null,
    visited: recorder.visited.slice(),
    frontier: recorder.frontier.slice(),
    treeEdges: recorder.treeEdges.slice(),
    activeEdge: options.activeEdge ?? null,
    labels: { ...recorder.labels },
    edgeLabels: { ...recorder.edgeLabels },
    groups: { ...recorder.groups },
    structureTitle: recorder.structureTitle,
    structure: recorder.structure.slice(),
    note: options.note,
    line: options.line,
    tableHead: recorder.tableHead.slice(),
    table: copyTable(recorder.table),
    result: recorder.result,
    choice: usable(options.choice ?? null),
  });
  for (const row of recorder.table) {
    row.changed = false;
    row.focus = undefined;
  }
}

export function failed(error: string): Trace {
  return { steps: [], error: error };
}

export function finished(recorder: Recorder): Trace {
  return { steps: recorder.steps, error: "" };
}

export function nameOf(graph: Graph, id: string): string {
  for (const vertex of graph.vertices) {
    if (vertex.id === id) {
      return vertex.label;
    }
  }
  return "?";
}

export function namesOf(graph: Graph, ids: string[]): string[] {
  const names: string[] = [];
  for (const id of ids) {
    names.push(nameOf(graph, id));
  }
  return names;
}

export function compareNames(first: string, second: string): number {
  return first.localeCompare(second, "ru", { numeric: true });
}

export function sortedVertexIds(graph: Graph): string[] {
  const vertices = graph.vertices.slice();
  vertices.sort((first, second) => compareNames(first.label, second.label));
  const ids: string[] = [];
  for (const vertex of vertices) {
    ids.push(vertex.id);
  }
  return ids;
}

export function edgeTitle(graph: Graph, from: string, to: string, directed: boolean): string {
  const sign = directed ? " → " : " — ";
  return nameOf(graph, from) + sign + nameOf(graph, to);
}

export function vertexOptions(graph: Graph, ids: string[]): ChoiceOption[] {
  const options: ChoiceOption[] = [];
  for (const id of ids) {
    options.push({ id: id, label: nameOf(graph, id) });
  }
  options.sort((first, second) => compareNames(first.label, second.label));
  return options;
}

export function addOnce(list: string[], id: string) {
  if (!list.includes(id)) {
    list.push(id);
  }
}

export function removeFrom(list: string[], id: string) {
  const index = list.indexOf(id);
  if (index !== -1) {
    list.splice(index, 1);
  }
}

export function shuffleOptions(options: ChoiceOption[], seed: number): ChoiceOption[] {
  const list = options.slice();
  let state = (seed * 9301 + 49297) % 233280;
  for (let i = list.length - 1; i > 0; i--) {
    state = (state * 9301 + 49297) % 233280;
    const j = Math.floor((state / 233280) * (i + 1));
    const keep = list[i];
    list[i] = list[j];
    list[j] = keep;
  }
  const result: ChoiceOption[] = [];
  let none: ChoiceOption | null = null;
  for (const option of list) {
    if (option.id === NONE_OPTION.id) {
      none = option;
    } else {
      result.push(option);
    }
  }
  if (none !== null) {
    result.push(none);
  }
  return result;
}

export function singleChoice(
  question: string,
  options: ChoiceOption[],
  answer: string | string[],
  why: string,
  seed: number,
  { kind = "options", fixed = [] }: ChoiceExtra = {},
): Choice {
  return {
    kind: kind,
    question: question,
    options: shuffleOptions(options, seed),
    answers: typeof answer === "string" ? [answer] : answer,
    multiple: false,
    why: why,
    fixed: fixed,
  };
}

export function manyChoice(
  question: string,
  options: ChoiceOption[],
  answers: string[],
  why: string,
  seed: number,
  { kind = "options", fixed = [] }: ChoiceExtra = {},
): Choice {
  const all = options.slice();
  let hasNone = false;
  for (const option of all) {
    if (option.id === NONE_OPTION.id) {
      hasNone = true;
    }
  }
  if (!hasNone) {
    all.push(NONE_OPTION);
  }
  let right = answers.slice();
  if (right.length === 0) {
    right = [NONE_OPTION.id];
  }
  return {
    kind: kind,
    question: question,
    options: shuffleOptions(all, seed),
    answers: right,
    multiple: true,
    why: why,
    fixed: fixed,
  };
}

export function yesNoChoice(question: string, answer: boolean, why: string): Choice {
  return {
    kind: "options",
    question,
    options: [
      { id: "yes", label: "Да" },
      { id: "no", label: "Нет" },
    ],
    answers: [answer ? "yes" : "no"],
    multiple: false,
    why,
    fixed: [],
  };
}

export function numberChoice(
  question: string,
  right: number,
  wrong: number[],
  why: string,
  seed: number,
): Choice {
  return singleChoice(question, numberOptions(right, wrong), numberText(right), why, seed, {
    kind: "number",
  });
}

export function numberOptions(right: number, wrong: number[]): ChoiceOption[] {
  const values: string[] = [numberText(right)];
  for (const value of wrong) {
    const text = numberText(value);
    if (!values.includes(text)) {
      values.push(text);
    }
  }
  const options: ChoiceOption[] = [];
  for (const value of values) {
    options.push({ id: value, label: value });
  }
  return options;
}

export function numberText(value: number): string {
  if (value === Infinity) {
    return "∞";
  }
  return String(value);
}

export function isRightAnswer(choice: Choice, picked: string[]): boolean {
  if (!choice.multiple) {
    return picked.length === 1 && choice.answers.includes(picked[0]);
  }
  if (picked.length !== choice.answers.length) {
    return false;
  }
  for (const id of picked) {
    if (!choice.answers.includes(id)) {
      return false;
    }
  }
  return true;
}

export function usable(choice: Choice | null): Choice | null {
  if (choice === null || choice.options.length < 2) {
    return null;
  }
  return choice;
}

export function plusText(value: number): string {
  if (value < 0) {
    return " + (−" + -value + ")";
  }
  return " + " + value;
}
