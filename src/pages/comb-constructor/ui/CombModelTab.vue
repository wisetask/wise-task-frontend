<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import type { AstNode, SetNode, TaskAst } from "@/entities/combinatorics";
import { UiButton, UiIcon, UiSegmented } from "@/shared/ui";
import {
  cloneNode,
  COMB_TASK_TEMPLATES,
  createDefaultAstNode,
  createDefaultSetNode,
  type CombTaskTemplate,
  type SelectedTarget,
  type VisibleTreeItem,
} from "../model/astFactories";
import AstContextMenu, { type ContextMenuState } from "./AstContextMenu.vue";
import AstJsonEditor from "./AstJsonEditor.vue";
import AstNodeInspector from "./AstNodeInspector.vue";
import AstTreeBranch from "./AstTreeBranch.vue";
import CombHelpModal from "./CombHelpModal.vue";

const props = defineProps<{
  task: TaskAst;
  selectedIds: readonly string[];
  selectedItems: VisibleTreeItem[];
  primaryTarget: SelectedTarget;
  selectedNode: SetNode | AstNode | null;
  collapsedIds: ReadonlySet<string>;
  canUndo: boolean;
  canRedo: boolean;
  fullJsonError: string | null;
}>();

const mode = defineModel<"tree" | "json">("mode", { required: true });
const fullJsonText = defineModel<string>("fullJsonText", { required: true });

const emit = defineEmits<{
  nodeClick: [target: SelectedTarget, modifiers: { ctrl: boolean; shift: boolean }];
  selectSingle: [target: SelectedTarget];
  toggleCollapse: [id: string];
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
  applyTemplate: [tpl: CombTaskTemplate];
}>();

const templatesOpen = ref(false);
const hotkeysOpen = ref(false);
const helpOpen = ref(false);
const ctxMenu = ref<ContextMenuState | null>(null);

const zoomPercent = ref(100);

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

        <button
          type="button"
          class="comb-model-tab__pill-btn"
          :aria-expanded="templatesOpen"
          @click="
            templatesOpen = !templatesOpen;
            hotkeysOpen = false;
          "
        >
          Шаблоны моделей
        </button>

        <button
          v-if="mode === 'tree'"
          type="button"
          class="comb-model-tab__pill-btn"
          :aria-expanded="hotkeysOpen"
          @click="
            hotkeysOpen = !hotkeysOpen;
            templatesOpen = false;
          "
        >
          Горячие клавиши
        </button>
      </div>

      <div class="comb-model-tab__bar-right">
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

    <div v-if="templatesOpen" class="comb-model-tab__drawer">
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

    <div
      v-if="hotkeysOpen && mode === 'tree'"
      class="comb-model-tab__drawer comb-model-tab__hotkeys"
    >
      <span><kbd>ПКМ</kbd> Меню узла</span>
      <span><kbd>Ctrl+Click</kbd> / <kbd>Shift+Click</kbd> Мультивыделение</span>
      <span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> Навигация</span>
      <span><kbd>Ctrl+C</kbd> / <kbd>Ctrl+V</kbd> Копировать / Вставить</span>
      <span><kbd>Ctrl+D</kbd> Дублировать ветку</span>
      <span><kbd>Del</kbd> Удалить ветку</span>
      <span><kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Shift+Z</kbd> Отмена / Повтор</span>
    </div>

    <div v-if="mode === 'tree'" class="comb-model-tab__split">
      <section
        class="comb-model-tab__tree-pane"
        aria-label="Структура задачи"
        :style="{ '--tree-scale': zoomPercent / 100 }"
        @wheel="onTreeWheel"
      >
        <div class="comb-model-tab__section">
          <div class="comb-model-tab__section-head">sourceSet (пространство исходов)</div>
          <AstTreeBranch
            kind="set"
            :node="task.sourceSet"
            :path="[]"
            :selected-ids="selectedIds"
            :collapsed-ids="collapsedIds"
            @node-click="(t, m) => emit('nodeClick', t, m)"
            @node-context-menu="onNodeContextMenu"
            @toggle-collapse="emit('toggleCollapse', $event)"
            @quick-add="(p, next) => emit('quickAddBranch', 'set', p, next)"
          />
        </div>

        <div class="comb-model-tab__section">
          <div class="comb-model-tab__section-head">verifier (предикат проверки item)</div>
          <AstTreeBranch
            kind="ast"
            :node="task.verifier"
            :path="[]"
            :selected-ids="selectedIds"
            :collapsed-ids="collapsedIds"
            @node-click="(t, m) => emit('nodeClick', t, m)"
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

    <CombHelpModal
      v-if="helpOpen"
      @close="helpOpen = false"
      @insert-verifier="(ast, title) => emit('insertVerifier', ast, title)"
      @open-templates="
        templatesOpen = true;
        hotkeysOpen = false;
      "
    />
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

.comb-model-tab__pill-btn {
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

.comb-model-tab__pill-btn:hover,
.comb-model-tab__pill-btn[aria-expanded="true"] {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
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

.comb-model-tab__drawer {
  display: flex;
  flex-wrap: wrap;
  flex-shrink: 0;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.comb-model-tab__hotkeys {
  gap: var(--space-2) var(--space-4);
  color: var(--color-text-muted);
  font-size: 12px;
  user-select: none;
}

.comb-model-tab__hotkeys kbd {
  padding: 1px 5px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-page);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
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
}

.comb-model-tab__tpl-card:hover {
  border-color: var(--color-accent);
}

.comb-model-tab__tpl-title {
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.comb-model-tab__tpl-note {
  color: var(--color-text-muted);
  font-size: 12px;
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

@media (max-width: 960px) {
  .comb-model-tab__split {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}
</style>
