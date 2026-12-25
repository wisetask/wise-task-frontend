import { describe, expect, it } from "vitest";
import { draftFromTask, editableTask, draftSnapshot, type BackendTaskForEdit } from "./editDraft";
import { toTaskGraphInput } from "./taskInput";

function treeTask(): BackendTaskForEdit {
  return {
    id: "t1",
    name: "Дерево",
    description: "Сделайте граф деревом",
    category: "Деревья",
    isPublic: true,
    isHiddenMistake: true,
    graphType: "UNDIRECT",
    rule: { isColor: false, isEdit: true, isMove: true, isDelete: true },
    graph: {
      id: "g1",
      isDirect: false,
      vertexList: [
        { id: 1, label: "A", weight: 0, xCoordinate: 0, yCoordinate: 0, color: "GRAY" },
        { id: 2, label: "B", weight: 0, xCoordinate: 100, yCoordinate: 0, color: "GRAY" },
      ],
      edgeList: [{ source: 1, target: 2, weight: 0, label: "", color: "GRAY" }],
    },
    conditions: [
      {
        plugin: { id: "tree", name: "Граф — дерево" },
        pluginType: "GRAPH_PROPERTY",
        value: "Выполняется",
        sign: "",
        mistakeText: "Это не дерево",
      },
    ],
  };
}

describe("draft from an existing task", () => {
  it("fills the draft with the task fields, graph, rules and checks", () => {
    const draft = draftFromTask(treeTask());
    expect(draft.name).toBe("Дерево");
    expect(draft.category).toBe("Деревья");
    expect(draft.description).toBe("Сделайте граф деревом");
    expect(draft.isPublic).toBe(true);
    expect(draft.hasGraph).toBe(true);
    expect(draft.graph.vertices.length).toBe(2);
    expect(draft.graph.edges.length).toBe(1);
    expect(draft.rules.canColor).toBe(false);
    expect(draft.rules.canMove).toBe(true);
    expect(draft.rules.direction).toBe("undirected");
    expect(draft.conditions.length).toBe(1);
    expect(draft.conditions[0].mistakeText).toBe("Это не дерево");
  });

  it("treats a task without vertices as a task without a graph", () => {
    const task = treeTask();
    task.graph = null;
    task.graphType = "DIRECT";
    const draft = draftFromTask(task);
    expect(draft.hasGraph).toBe(false);
    expect(draft.graph.isDirected).toBe(true);
    expect(draft.rules.direction).toBe("directed");
  });

  it("sends the same task back after loading it", () => {
    const task = treeTask();
    const input = toTaskGraphInput(draftFromTask(task));
    expect(input.name).toBe(task.name);
    expect(input.graphType).toBe("UNDIRECT");
    expect(input.rule).toEqual(task.rule);
    expect(input.condition[0]).toMatchObject({ pluginId: "tree", order: 1 });
  });

  it("sees no changes in a freshly loaded task", () => {
    expect(draftSnapshot(draftFromTask(treeTask()))).toBe(draftSnapshot(draftFromTask(treeTask())));
  });

  it("sees changed fields, graph and checks", () => {
    const saved = draftSnapshot(draftFromTask(treeTask()));

    const renamed = draftFromTask(treeTask());
    renamed.name = "Лес";
    expect(draftSnapshot(renamed)).not.toBe(saved);

    const moved = draftFromTask(treeTask());
    moved.graph.vertices[0].x = 40;
    expect(draftSnapshot(moved)).not.toBe(saved);

    const withoutChecks = draftFromTask(treeTask());
    withoutChecks.conditions = [];
    expect(draftSnapshot(withoutChecks)).not.toBe(saved);
  });

  it("ignores edits that will not reach the backend", () => {
    const saved = draftSnapshot(draftFromTask(treeTask()));
    const spaced = draftFromTask(treeTask());
    spaced.name = "  Дерево ";
    expect(draftSnapshot(spaced)).toBe(saved);
  });

  it("keeps the task id, name and hidden mistakes aside from the draft", () => {
    const item = editableTask(treeTask());
    expect(item.id).toBe("t1");
    expect(item.name).toBe("Дерево");
    expect(item.isHiddenMistake).toBe(true);
  });
});
