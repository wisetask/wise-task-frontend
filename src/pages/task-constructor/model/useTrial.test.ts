import { describe, expect, it } from "vitest";
import { nextTick, ref } from "vue";
import { addVertex } from "@/entities/graph";
import { createTaskDraft, type ConstructorTab } from "./taskDraft";
import { useTrial } from "./useTrial";

function openedTrial() {
  const draft = ref(createTaskDraft());
  draft.value.hasGraph = true;
  draft.value.graph = addVertex(draft.value.graph, 0, 0);
  const activeTab = ref<ConstructorTab>("main");
  return { draft, activeTab, trial: useTrial(draft, activeTab) };
}

async function visit(activeTab: { value: ConstructorTab }, tab: ConstructorTab) {
  activeTab.value = tab;
  await nextTick();
}

describe("useTrial", () => {
  it("keeps the answer when the author looks at another tab and comes back", async () => {
    const { activeTab, trial } = openedTrial();
    await visit(activeTab, "student");
    trial.trialGraph.value = addVertex(trial.trialGraph.value, 100, 0);
    await visit(activeTab, "main");
    await visit(activeTab, "student");
    expect(trial.trialGraph.value.vertices).toHaveLength(2);
  });

  it("starts again when the graph of the task or its rules have changed", async () => {
    const { draft, activeTab, trial } = openedTrial();
    await visit(activeTab, "student");
    trial.trialGraph.value = addVertex(trial.trialGraph.value, 100, 0);
    await visit(activeTab, "main");
    draft.value.rules = { ...draft.value.rules, canDelete: !draft.value.rules.canDelete };
    await visit(activeTab, "student");
    expect(trial.trialGraph.value.vertices).toHaveLength(1);
  });

  it("starts again by request and never touches the draft", async () => {
    const { draft, activeTab, trial } = openedTrial();
    await visit(activeTab, "student");
    trial.trialGraph.value = addVertex(trial.trialGraph.value, 100, 0);
    expect(draft.value.graph.vertices).toHaveLength(1);
    trial.restart();
    expect(trial.trialGraph.value.vertices).toHaveLength(1);
  });
});
