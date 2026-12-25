import { createEmptyGraph, fromBackendGraph, type BackendGraph } from "@/entities/graph";
import { conditionsFromTask, type BackendPluginInfo } from "@/features/task-conditions";
import type { TaskDraft } from "./taskDraft";
import { rulesFromInput, toTaskGraphInput, type GraphTypeInput, type RuleInput } from "./taskInput";

export interface BackendTaskForEdit {
  id: string;
  name: string;
  description: string;
  category: string;
  isPublic: boolean;
  isHiddenMistake: boolean;
  graphType: GraphTypeInput;
  rule: RuleInput;
  graph?: BackendGraph | null;
  conditions?: BackendPluginInfo[] | null;
}

export interface EditableTask {
  id: string;
  name: string;
  isHiddenMistake: boolean;
  draft: TaskDraft;
}

export function draftFromTask(task: BackendTaskForEdit): TaskDraft {
  const rules = rulesFromInput(task.rule, task.graphType);
  let graph = createEmptyGraph(task.graphType === "DIRECT");
  let hasGraph = false;
  if (task.graph) {
    const imported = fromBackendGraph(task.graph).graph;
    if (imported.vertices.length > 0) {
      graph = imported;
      hasGraph = true;
    }
  }
  return {
    name: task.name,
    category: task.category,
    description: task.description,
    isPublic: task.isPublic,
    hasGraph: hasGraph,
    graph: graph,
    rules: rules,
    conditions: conditionsFromTask(task.conditions ?? []),
  };
}

export function draftSnapshot(draft: TaskDraft): string {
  return JSON.stringify(toTaskGraphInput(draft));
}

export function editableTask(task: BackendTaskForEdit): EditableTask {
  return {
    id: task.id,
    name: task.name,
    isHiddenMistake: task.isHiddenMistake,
    draft: draftFromTask(task),
  };
}
