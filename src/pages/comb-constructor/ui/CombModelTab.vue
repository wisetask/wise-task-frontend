<script setup lang="ts">
import { ref } from "vue";
import type { AstNode, SetNode, TaskAst } from "@/entities/combinatorics";
import { UiButton, UiIcon, UiSegmented, UiTextArea } from "@/shared/ui";
import {
  COMB_TASK_TEMPLATES,
  type CombTaskTemplate,
  type SelectedTarget,
} from "../model/astFactories";
import type { RunnerStats } from "../model/useCombConstructor";
import AstNodeInspector from "./AstNodeInspector.vue";
import AstTreeBranch from "./AstTreeBranch.vue";

defineProps<{
  task: TaskAst;
  selectedTarget: SelectedTarget;
  selectedNode: SetNode | AstNode | null;
  fullJsonError: string | null;
  isRunning: boolean;
  runnerStats: RunnerStats | null;
  runnerError: string | null;
}>();

const mode = defineModel<"tree" | "json">("mode", { required: true });
const fullJsonText = defineModel<string>("fullJsonText", { required: true });

const emit = defineEmits<{
  selectTarget: [target: SelectedTarget];
  updateNode: [next: SetNode | AstNode];
  quickAddBranch: [
    kind: "set" | "ast",
    path: Array<string | number>,
    nextParent: SetNode | AstNode,
  ];
  applyTemplate: [tpl: CombTaskTemplate];
  runVerification: [];
}>();

const templatesOpen = ref(false);

const modeOptions = [
  { value: "tree", label: "Дерево и инспектор" },
  { value: "json", label: "JSON AST" },
];
</script>

<template>
  <div class="comb-model-tab">
    <div class="comb-model-tab__bar">
      <div class="comb-model-tab__bar-left">
        <UiSegmented v-model="mode" label="Режим редактора AST" :options="modeOptions" />

        <button
          type="button"
          class="comb-model-tab__tpl-btn"
          :aria-expanded="templatesOpen"
          @click="templatesOpen = !templatesOpen"
        >
          <span>Шаблоны моделей</span>
        </button>
      </div>

      <div class="comb-model-tab__runner-bar">
        <span v-if="runnerStats" class="comb-model-tab__result-pill">
          Ответ: <b>{{ runnerStats.valid.toLocaleString("ru-RU") }}</b> из
          {{ runnerStats.total.toLocaleString("ru-RU") }} ({{ runnerStats.durationMs }} мс)
        </span>
        <span v-else-if="runnerError" class="comb-model-tab__err-pill">
          {{ runnerError }}
        </span>

        <UiButton
          size="sm"
          variant="primary"
          :disabled="isRunning || Boolean(fullJsonError)"
          @click="emit('runVerification')"
        >
          <UiIcon name="check" :size="14" />
          <span>{{ isRunning ? "Вычисляем..." : "Запустить перебор" }}</span>
        </UiButton>
      </div>
    </div>

    <div v-if="templatesOpen" class="comb-model-tab__templates">
      <button
        v-for="tpl in COMB_TASK_TEMPLATES"
        :key="tpl.id"
        type="button"
        class="comb-model-tab__tpl-card"
        @click="
          emit('applyTemplate', tpl);
          templatesOpen = false;
        "
      >
        <strong class="comb-model-tab__tpl-title">{{ tpl.title }}</strong>
        <span class="comb-model-tab__tpl-note">{{ tpl.note }}</span>
      </button>
    </div>

    <div v-if="fullJsonError" class="comb-model-tab__alert" role="alert">
      {{ fullJsonError }}
    </div>

    <div v-if="mode === 'tree'" class="comb-model-tab__split">
      <section class="comb-model-tab__tree-pane" aria-label="Структура задачи">
        <div class="comb-model-tab__section">
          <div class="comb-model-tab__section-head">sourceSet (пространство исходов)</div>
          <AstTreeBranch
            kind="set"
            :node="task.sourceSet"
            :path="[]"
            :selected="selectedTarget"
            @select="emit('selectTarget', $event)"
            @quick-add="(p, next) => emit('quickAddBranch', 'set', p, next)"
          />
        </div>

        <div class="comb-model-tab__section">
          <div class="comb-model-tab__section-head">verifier (предикат проверки item)</div>
          <AstTreeBranch
            kind="ast"
            :node="task.verifier"
            :path="[]"
            :selected="selectedTarget"
            @select="emit('selectTarget', $event)"
            @quick-add="(p, next) => emit('quickAddBranch', 'ast', p, next)"
          />
        </div>
      </section>

      <AstNodeInspector
        class="comb-model-tab__inspector"
        :target="selectedTarget"
        :node="selectedNode"
        @update="emit('updateNode', $event)"
        @select-path="emit('selectTarget', { kind: selectedTarget.kind, path: $event })"
      />
    </div>

    <div v-else class="comb-model-tab__json-pane">
      <UiTextArea
        v-model="fullJsonText"
        label="Полный JSON задачи (TaskAst)"
        :rows="28"
        class="comb-model-tab__json-area"
      />
    </div>
  </div>
</template>

<style scoped>
.comb-model-tab {
  display: flex;
  flex-direction: column;
  flex: 1;
  width: 100%;
  min-height: 0;
  padding: var(--space-3) var(--space-4);
  gap: var(--space-3);
}

.comb-model-tab__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.comb-model-tab__bar-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.comb-model-tab__tpl-btn {
  display: inline-flex;
  align-items: center;
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.comb-model-tab__tpl-btn:hover,
.comb-model-tab__tpl-btn[aria-expanded="true"] {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.comb-model-tab__templates {
  display: flex;
  flex-wrap: wrap;
  flex-shrink: 0;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.comb-model-tab__tpl-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  user-select: none;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    transform var(--duration) var(--ease-spring);
}

.comb-model-tab__tpl-card:hover {
  border-color: var(--color-accent);
  transform: translateY(-1px);
}

.comb-model-tab__tpl-title {
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.comb-model-tab__tpl-note {
  color: var(--color-text-muted);
  font-size: 12px;
}

.comb-model-tab__runner-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.comb-model-tab__result-pill {
  padding: 4px 10px;
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.comb-model-tab__err-pill {
  color: var(--color-danger);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.comb-model-tab__alert {
  flex-shrink: 0;
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-danger);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.comb-model-tab__split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  flex: 1;
  min-height: 0;
  gap: var(--space-3);
}

.comb-model-tab__tree-pane {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  min-height: 0;
  padding: var(--space-4);
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.comb-model-tab__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: max-content;
}

.comb-model-tab__section-head {
  position: sticky;
  left: 0;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  user-select: none;
}

.comb-model-tab__inspector {
  min-height: 0;
  overflow-y: auto;
}

.comb-model-tab__json-pane {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  overflow-y: auto;
}

.comb-model-tab__json-area :deep(textarea) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.5;
}

@media (max-width: 960px) {
  .comb-model-tab__split {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}
</style>
