<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { AstNode, SetNode, TaskAst } from "@/entities/combinatorics";
import { UiButton, UiIcon, UiSegmented } from "@/shared/ui";
import {
  cloneNode,
  createDefaultAstNode,
  createDefaultSetNode,
  type SelectedTarget,
  type SetMetrics,
  type VisibleTreeItem,
} from "../model/astFactories";
import type { RunnerStats } from "../model/useCombConstructor";
import AstContextMenu, { type ContextMenuState } from "./AstContextMenu.vue";
import AstJsonEditor from "./AstJsonEditor.vue";
import AstNodeInspector from "./AstNodeInspector.vue";
import AstTreeBranch from "./AstTreeBranch.vue";
import CombHelpModal from "./CombHelpModal.vue";
import { getNodeDoc, type NodeDocSummary } from "../model/helpDocs";

const WORKER_LIMIT = 80_000_000;

const props = defineProps<{
  task: TaskAst;
  selectedIds: readonly string[];
  selectedItems: VisibleTreeItem[];
  primaryTarget: SelectedTarget;
  selectedNode: SetNode | AstNode | null;
  setMetrics: SetMetrics;
  collapsedIds: ReadonlySet<string>;
  canUndo: boolean;
  canRedo: boolean;
  fullJsonError: string | null;
  isRunning: boolean;
  runnerStats: RunnerStats | null;
  runnerError: string | null;
}>();

const mode = defineModel<"tree" | "json">("mode", { required: true });
const fullJsonText = defineModel<string>("fullJsonText", { required: true });

const emit = defineEmits<{
  nodeClick: [target: SelectedTarget, modifiers: { ctrl: boolean; shift: boolean }];
  selectSingle: [target: SelectedTarget];
  toggleCollapse: [id: string];
  collapseAll: [kind: "set" | "ast"];
  expandAll: [kind: "set" | "ast"];
  moveStep: [delta: -1 | 1];
  arrowHorizontal: [dir: "left" | "right"];
  selectAll: [];
  clearSelection: [];
  undo: [];
  redo: [];
  copy: [];
  paste: [];
  duplicate: [];
  delete: [];
  wrapGroup: [type: "And" | "Or"];
  unwrap: [];
  updateNode: [next: SetNode | AstNode];
  insertVerifier: [ast: AstNode, title: string];
  quickAddBranch: [
    kind: "set" | "ast",
    path: Array<string | number>,
    nextParent: SetNode | AstNode,
  ];
  runVerification: [];
}>();

const helpOpen = ref(false);
const helpInitialQuery = ref("");
const ctxMenu = ref<ContextMenuState | null>(null);
const zoomPercent = ref(100);

const hoverTip = ref<{ doc: NodeDocSummary; x: number; y: number } | null>(null);
let showTipTimer = 0;
let hideTipTimer = 0;

const cardinalityBadge = computed(() => {
  const c = props.setMetrics.cardinality;
  if (c === null) return null;
  if (!Number.isFinite(c) || c > WORKER_LIMIT) {
    return {
      text: !Number.isFinite(c) ? "|Ω| → ∞" : `|Ω| = ${c.toLocaleString("ru-RU")} (> 30M)`,
      level: "danger" as const,
      title: "Превышен лимит перебора Web Worker (80 000 000 исходов)",
    };
  }
  if (c > 1_000_000) {
    return {
      text: `|Ω| = ${c.toLocaleString("ru-RU")}`,
      level: "warn" as const,
      title: "Большое пространство исходов: проверка может занять 1–2 секунды",
    };
  }
  return {
    text: `|Ω| = ${c.toLocaleString("ru-RU")}`,
    level: "ok" as const,
    title: "Оценка числа элементарных исходов",
  };
});

function openHelpFor(typeName?: string) {
  hoverTip.value = null;
  helpInitialQuery.value = typeName ?? "";
  helpOpen.value = true;
}

function onNodeHover(payload: { type: string; rect: DOMRect } | null) {
  window.clearTimeout(showTipTimer);
  window.clearTimeout(hideTipTimer);

  if (!payload) {
    hideTipTimer = window.setTimeout(() => {
      hoverTip.value = null;
    }, 180);
    return;
  }

  const doc = getNodeDoc(payload.type);
  if (!doc) return;

  showTipTimer = window.setTimeout(() => {
    const x = Math.min(payload.rect.left, window.innerWidth - 360);
    const y = payload.rect.bottom + 6;
    hoverTip.value = { doc, x: Math.max(12, x), y };
  }, 350);
}

function cancelHideTip() {
  window.clearTimeout(hideTipTimer);
}

function setZoom(next: number) {
  zoomPercent.value = Math.min(160, Math.max(70, Math.round(next / 10) * 10));
}

function onTreeWheel(event: WheelEvent) {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  setZoom(zoomPercent.value + (event.deltaY < 0 ? 10 : -10));
}

const modeOptions = [
  { value: "tree", label: "Дерево и инспектор" },
  { value: "json", label: "JSON AST" },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return true;
  }
  return target instanceof HTMLElement && target.isContentEditable;
}

function onNodeContextMenu(target: SelectedTarget, event: MouseEvent) {
  const id = `${target.kind}:${target.path.join(".")}`;
  if (!props.selectedIds.includes(id)) {
    emit("selectSingle", target);
  }
  ctxMenu.value = { x: event.clientX, y: event.clientY, target };
}

function addBranchToPrimary() {
  const n = props.selectedNode;
  if (!n) return;
  if (n.type === "DecartSet") {
    emit("updateNode", { ...n, dimensions: [...n.dimensions, createDefaultSetNode("NumericSet")] });
  } else if (n.type === "UnionSet") {
    emit("updateNode", { ...n, sets: [...n.sets, createDefaultSetNode("NumericSet")] });
  } else if (n.type === "And" || n.type === "Or") {
    emit("updateNode", {
      ...n,
      conditions: [...(n.conditions ?? []), createDefaultAstNode("Equals")],
    });
  }
}

function wrapPrimaryWith(type: "Not" | "And" | "Or") {
  const n = props.selectedNode as AstNode | null;
  if (!n || props.primaryTarget.kind !== "ast") return;
  if (type === "Not") {
    emit("updateNode", { type: "Not", condition: cloneNode(n) });
  } else {
    emit("updateNode", {
      type,
      conditions: [cloneNode(n), createDefaultAstNode("Equals")],
    });
  }
}

function onEditorKeyDown(event: KeyboardEvent) {
  if (
    event.key === "F1" ||
    (event.key === "?" && !isTypingTarget(event.target) && !event.ctrlKey && !event.metaKey)
  ) {
    event.preventDefault();
    helpOpen.value = !helpOpen.value;
    return;
  }

  const ctrl = event.ctrlKey || event.metaKey;

  if (ctrl && (event.key === "=" || event.key === "+")) {
    event.preventDefault();
    setZoom(zoomPercent.value + 10);
    return;
  }
  if (ctrl && event.key === "-") {
    event.preventDefault();
    setZoom(zoomPercent.value - 10);
    return;
  }
  if (ctrl && event.key === "0") {
    event.preventDefault();
    setZoom(100);
    return;
  }

  if (helpOpen.value || mode.value !== "tree" || isTypingTarget(event.target)) return;

  if (ctrl && event.code === "KeyZ") {
    event.preventDefault();
    if (event.shiftKey) emit("redo");
    else emit("undo");
    return;
  }
  if (ctrl && event.code === "KeyY") {
    event.preventDefault();
    emit("redo");
    return;
  }
  if (ctrl && event.code === "KeyC") {
    event.preventDefault();
    emit("copy");
    return;
  }
  if (ctrl && event.code === "KeyV") {
    event.preventDefault();
    emit("paste");
    return;
  }
  if (ctrl && event.code === "KeyD") {
    event.preventDefault();
    emit("duplicate");
    return;
  }
  if (ctrl && event.code === "KeyA") {
    event.preventDefault();
    emit("selectAll");
    return;
  }
  if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    emit("delete");
    return;
  }
  if (event.key === "Escape") {
    ctxMenu.value = null;
    emit("clearSelection");
    return;
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    emit("moveStep", -1);
    return;
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    emit("moveStep", 1);
    return;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    emit("arrowHorizontal", "left");
    return;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    emit("arrowHorizontal", "right");
  }
}

onMounted(() => {
  window.addEventListener("keydown", onEditorKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onEditorKeyDown);
  window.clearTimeout(showTipTimer);
  window.clearTimeout(hideTipTimer);
});
</script>

<template>
  <div class="comb-model-tab">
    <div class="comb-model-tab__bar">
      <div class="comb-model-tab__bar-left">
        <UiSegmented v-model="mode" label="Режим редактора AST" :options="modeOptions" />

        <div v-if="mode === 'tree'" class="comb-model-tab__history">
          <button
            type="button"
            class="comb-model-tab__icon-btn"
            :disabled="!canUndo"
            title="Отменить (Ctrl+Z)"
            @click="emit('undo')"
          >
            <UiIcon name="rotateCcw" :size="14" />
          </button>
          <button
            type="button"
            class="comb-model-tab__icon-btn comb-model-tab__icon-btn--flip"
            :disabled="!canRedo"
            title="Повторить (Ctrl+Shift+Z)"
            @click="emit('redo')"
          >
            <UiIcon name="rotateCcw" :size="14" />
          </button>
        </div>
      </div>

      <div class="comb-model-tab__bar-right">
        <div class="comb-model-tab__runner">
          <UiButton
            size="sm"
            variant="secondary"
            :disabled="isRunning || Boolean(fullJsonError)"
            title="Запустить полный перебор в Web Worker и узнать точный ответ"
            @click="emit('runVerification')"
          >
            <UiIcon name="play" :size="13" />
            <span>{{ isRunning ? "Считаем..." : "Проверить" }}</span>
          </UiButton>

          <span
            v-if="runnerError"
            class="comb-model-tab__run-stat comb-model-tab__run-stat--err"
            :title="runnerError"
          >
            {{ runnerError }}
          </span>
          <span
            v-else-if="runnerStats"
            class="comb-model-tab__run-stat comb-model-tab__run-stat--ok"
          >
            <template v-if="task.verifierOptions?.mode === 'list' && runnerStats.listValues">
              Список ({{ runnerStats.listValues.length }}):
              <b
                >{{ runnerStats.listValues.slice(0, 8).join("; ")
                }}{{ runnerStats.listValues.length > 8 ? "; …" : "" }}</b
              >
            </template>
            <template v-else>
              Ответ:
              <b>
                {{
                  task.verifierOptions?.normalize !== undefined && runnerStats.fraction
                    ? runnerStats.fraction.formatted
                    : runnerStats.valid.toLocaleString("ru-RU")
                }}
              </b>
              / {{ runnerStats.total.toLocaleString("ru-RU") }}
            </template>
            ({{ runnerStats.durationMs }} мс)
          </span>
        </div>

        <div class="comb-model-tab__zoom" role="group" aria-label="Масштаб области модели">
          <button
            type="button"
            class="comb-model-tab__zoom-btn"
            :disabled="zoomPercent <= 70"
            title="Уменьшить масштаб (Ctrl + −)"
            @click="setZoom(zoomPercent - 10)"
          >
            −
          </button>
          <button
            type="button"
            class="comb-model-tab__zoom-val"
            title="Сбросить масштаб до 100% (Ctrl + 0)"
            @click="setZoom(100)"
          >
            {{ zoomPercent }}%
          </button>
          <button
            type="button"
            class="comb-model-tab__zoom-btn"
            :disabled="zoomPercent >= 160"
            title="Увеличить масштаб (Ctrl + +)"
            @click="setZoom(zoomPercent + 10)"
          >
            +
          </button>
        </div>

        <UiButton
          size="sm"
          :variant="helpOpen ? 'primary' : 'secondary'"
          title="Справочник по множествам, узлам AST и рецептам (F1 или ?)"
          @click="helpOpen = !helpOpen"
        >
          <UiIcon name="notebook" :size="14" />
          <span>Справка</span>
        </UiButton>
      </div>
    </div>

    <div v-if="mode === 'tree'" class="comb-model-tab__split">
      <section
        class="comb-model-tab__tree-pane"
        aria-label="Структура задачи"
        :style="{ '--tree-scale': zoomPercent / 100 }"
        @wheel="onTreeWheel"
      >
        <div class="comb-model-tab__section">
          <div class="comb-model-tab__section-head">
            <span>sourceSet (пространство исходов)</span>
            <div class="comb-model-tab__section-tools">
              <span
                v-if="cardinalityBadge"
                class="comb-model-tab__card-badge"
                :class="`comb-model-tab__card-badge--${cardinalityBadge.level}`"
                :title="cardinalityBadge.title"
              >
                {{ cardinalityBadge.text }}
              </span>
              <button
                type="button"
                class="comb-model-tab__mini-btn"
                title="Развернуть все узлы множества"
                @click="emit('expandAll', 'set')"
              >
                +
              </button>
              <button
                type="button"
                class="comb-model-tab__mini-btn"
                title="Свернуть все узлы множества"
                @click="emit('collapseAll', 'set')"
              >
                −
              </button>
            </div>
          </div>
          <AstTreeBranch
            kind="set"
            :node="task.sourceSet"
            :path="[]"
            :selected-ids="selectedIds"
            :collapsed-ids="collapsedIds"
            @node-click="(t, m) => emit('nodeClick', t, m)"
            @node-hover="onNodeHover"
            @node-context-menu="onNodeContextMenu"
            @toggle-collapse="emit('toggleCollapse', $event)"
            @quick-add="(p, next) => emit('quickAddBranch', 'set', p, next)"
          />
        </div>

        <div class="comb-model-tab__section">
          <div class="comb-model-tab__section-head">
            <span>verifier (предикат проверки item)</span>
            <div class="comb-model-tab__section-tools">
              <button
                type="button"
                class="comb-model-tab__mini-btn"
                title="Развернуть все узлы верификатора"
                @click="emit('expandAll', 'ast')"
              >
                +
              </button>
              <button
                type="button"
                class="comb-model-tab__mini-btn"
                title="Свернуть все узлы верификатора"
                @click="emit('collapseAll', 'ast')"
              >
                −
              </button>
            </div>
          </div>
          <AstTreeBranch
            kind="ast"
            :node="task.verifier"
            :path="[]"
            :selected-ids="selectedIds"
            :collapsed-ids="collapsedIds"
            @node-click="(t, m) => emit('nodeClick', t, m)"
            @node-hover="onNodeHover"
            @node-context-menu="onNodeContextMenu"
            @toggle-collapse="emit('toggleCollapse', $event)"
            @quick-add="(p, next) => emit('quickAddBranch', 'ast', p, next)"
          />
        </div>
      </section>

      <AstNodeInspector
        class="comb-model-tab__inspector"
        :target="primaryTarget"
        :node="selectedNode"
        :selected-items="selectedItems"
        :item-length="setMetrics.itemLength"
        @update="emit('updateNode', $event)"
        @select-path="emit('selectSingle', { kind: primaryTarget.kind, path: $event })"
        @wrap-group="emit('wrapGroup', $event)"
        @duplicate-group="emit('duplicate')"
        @delete-group="emit('delete')"
        @clear-selection="emit('clearSelection')"
      />
    </div>

    <AstJsonEditor v-else v-model="fullJsonText" :scale="zoomPercent" @change-scale="setZoom" />

    <AstContextMenu
      v-if="ctxMenu !== null"
      :menu="ctxMenu"
      :primary-node="selectedNode"
      :selected-items="selectedItems"
      @close="ctxMenu = null"
      @add-branch="addBranchToPrimary"
      @copy="emit('copy')"
      @paste="emit('paste')"
      @duplicate="emit('duplicate')"
      @delete="emit('delete')"
      @wrap-not="wrapPrimaryWith('Not')"
      @wrap-and="wrapPrimaryWith('And')"
      @wrap-or="wrapPrimaryWith('Or')"
      @wrap-group="emit('wrapGroup', $event)"
      @unwrap="emit('unwrap')"
    />

    <div
      v-if="hoverTip"
      class="tree-tooltip"
      :style="{ left: `${hoverTip.x}px`, top: `${hoverTip.y}px` }"
      @mouseenter="cancelHideTip"
      @mouseleave="onNodeHover(null)"
    >
      <div class="tree-tooltip__title">
        {{ hoverTip.doc.type }}
        <span v-if="hoverTip.doc.title !== hoverTip.doc.type">— {{ hoverTip.doc.title }}</span>
      </div>
      <div v-if="hoverTip.doc.signature" class="tree-tooltip__sig">
        {{ hoverTip.doc.signature }}
      </div>
      <div class="tree-tooltip__desc">{{ hoverTip.doc.desc }}</div>
      <div v-if="hoverTip.doc.extra" class="tree-tooltip__extra">
        {{ hoverTip.doc.extra }}
      </div>
      <button type="button" class="tree-tooltip__link" @click="openHelpFor(hoverTip.doc.type)">
        Подробнее в справке →
      </button>
    </div>

    <CombHelpModal
      v-if="helpOpen"
      :initial-query="helpInitialQuery"
      @close="
        helpOpen = false;
        helpInitialQuery = '';
      "
      @insert-verifier="(ast, title) => emit('insertVerifier', ast, title)"
    />
  </div>
</template>

<style scoped>
.tree-tooltip {
  position: fixed;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 340px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-popover);
  font-size: 12.5px;
  line-height: 1.45;
}

.tree-tooltip__title {
  color: var(--color-accent);
  font-weight: 800;
}

.tree-tooltip__sig {
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
}

.tree-tooltip__extra {
  margin-top: 2px;
  padding-top: 4px;
  border-top: 1px dashed var(--color-border);
  color: var(--color-text-muted);
  font-size: 11.5px;
}

.tree-tooltip__link {
  align-self: flex-start;
  margin-top: 4px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-accent);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.tree-tooltip__link:hover {
  text-decoration: underline;
}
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

.comb-model-tab__bar-left,
.comb-model-tab__bar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.comb-model-tab__history {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding-left: var(--space-1);
}

.comb-model-tab__icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text);
  cursor: pointer;
}

.comb-model-tab__icon-btn:hover:not(:disabled) {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.comb-model-tab__icon-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.comb-model-tab__icon-btn--flip svg {
  transform: scaleX(-1);
}

.comb-model-tab__runner {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.comb-model-tab__run-stat {
  max-width: 320px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  user-select: none;
}

.comb-model-tab__run-stat--ok {
  background: color-mix(in srgb, var(--color-success) 14%, transparent);
  color: var(--color-success);
}

.comb-model-tab__run-stat--err {
  background: color-mix(in srgb, var(--color-danger) 14%, transparent);
  color: var(--color-danger);
}

.comb-model-tab__zoom {
  display: inline-flex;
  align-items: center;
  height: var(--control-height-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  overflow: hidden;
  user-select: none;
}

.comb-model-tab__zoom-btn,
.comb-model-tab__zoom-val {
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.comb-model-tab__zoom-btn {
  width: 26px;
}

.comb-model-tab__zoom-val {
  min-width: 46px;
  padding: 0 4px;
  border-left: 1px solid var(--color-border);
  border-right: 1px solid var(--color-border);
  font-variant-numeric: tabular-nums;
}

.comb-model-tab__zoom-btn:hover:not(:disabled),
.comb-model-tab__zoom-val:hover {
  background: var(--color-surface-hover);
  color: var(--color-accent);
}

.comb-model-tab__zoom-btn:disabled {
  opacity: 0.4;
  cursor: default;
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: 5px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  user-select: none;
}

.comb-model-tab__section-tools {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  text-transform: none;
  letter-spacing: normal;
}

.comb-model-tab__card-badge {
  padding: 1px 8px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
}

.comb-model-tab__card-badge--ok {
  background: color-mix(in srgb, var(--color-success) 15%, transparent);
  color: var(--color-success);
}

.comb-model-tab__card-badge--warn {
  background: color-mix(in srgb, #e09132 16%, transparent);
  color: #e09132;
}

.comb-model-tab__card-badge--danger {
  background: color-mix(in srgb, var(--color-danger) 15%, transparent);
  color: var(--color-danger);
}

.comb-model-tab__mini-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-page);
  color: var(--color-text-muted);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
}

.comb-model-tab__mini-btn:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.comb-model-tab__inspector {
  min-height: 0;
  overflow-y: auto;
}

@media (max-width: 960px) {
  .comb-model-tab__split {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}
</style>
