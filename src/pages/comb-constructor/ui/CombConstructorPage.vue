<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import type { AstNode, SetNode } from "@/entities/combinatorics";
import { UiButton, UiIcon } from "@/shared/ui";
import { useCombConstructor, type CombConstructorTab } from "../model/useCombConstructor";
import CombMainTab from "./CombMainTab.vue";
import CombModelTab from "./CombModelTab.vue";
import CombStudentTab from "./CombStudentTab.vue";

const {
  activeTab,
  task,
  tagsRaw,
  isDraftSaved,
  savePulse,
  hasUnsavedDbChanges,
  isClearing,
  selectedIds,
  selectedItems,
  primaryTarget,
  selectedNode,
  setMetrics,
  collapsedIds,
  canUndo,
  canRedo,
  undoTree,
  redoTree,
  selectSingle,
  handleNodeClick,
  toggleCollapse,
  collapseAllInTree,
  expandAllInTree,
  moveSelectionStep,
  handleArrowHorizontal,
  selectAllInActiveTree,
  clearMultiSelection,
  updateNodeAt,
  updateSelectedNode,
  copySelectedNode,
  pasteToSelectedNode,
  duplicateSelectedItems,
  deleteSelectedItems,
  wrapSelectedGroup,
  unwrapPrimaryNode,
  modelPaneMode,
  fullJsonText,
  fullJsonError,
  alertError,
  alertSuccess,
  toast,
  showToast,
  runToastAction,
  isRunning,
  runnerStats,
  runnerError,
  existingCategories,
  isExistingInDb,
  readinessItems,
  readinessPercent,
  clearDraftWithUndo,
  importFromFile,
  runVerification,
  saveToDatabase,
  downloadTaskJson,
} = useCombConstructor();

const tabs: Array<{ id: CombConstructorTab; title: string }> = [
  { id: "main", title: "Основное" },
  { id: "model", title: "Модель и верификатор" },
  { id: "student", title: "Что увидит студент" },
];

const tabDoneMap = computed<Record<CombConstructorTab, boolean>>(() => ({
  main: Boolean(
    task.value.metadata.name.trim() &&
    task.value.metadata.category?.trim() &&
    task.value.metadata.desc.trim(),
  ),
  model: runnerStats.value !== null && !fullJsonError.value,
  student: false,
}));

const tabButtons = new Map<string, HTMLElement>();
const slider = ref({ x: 0, width: 0 });

function setTabButton(id: string, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLElement) tabButtons.set(id, el);
  else tabButtons.delete(id);
}

function placeSlider() {
  const btn = tabButtons.get(activeTab.value);
  if (btn) {
    slider.value = { x: btn.offsetLeft, width: btn.offsetWidth };
  }
}

function onQuickAddBranch(
  kind: "set" | "ast",
  path: Array<string | number>,
  nextParent: SetNode | AstNode,
) {
  const id = `${kind}:${path.join(".")}`;
  if (collapsedIds.value.has(id)) {
    toggleCollapse(id);
  }
  selectSingle({ kind, path });
  updateNodeAt(kind, path, nextParent);
}
async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  await importFromFile(file);
  input.value = "";
}

function onKeyDown(event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey) return;
  if (event.key === "Enter") {
    event.preventDefault();
    saveToDatabase();
    return;
  }
  if (event.code === "KeyS") {
    event.preventDefault();
    showToast("Черновик сохраняется в браузере автоматически после каждого изменения.");
  }
}

function onInsertRecipeVerifier(ast: AstNode, title: string) {
  updateNodeAt("ast", [], ast);
  modelPaneMode.value = "tree";
  selectSingle({ kind: "ast", path: [] });
  showToast(`Рецепт «${title}» вставлен в verifier`);
}

watch(activeTab, () => nextTick(placeSlider));

onMounted(() => {
  nextTick(placeSlider);
  window.addEventListener("resize", placeSlider);
  window.addEventListener("keydown", onKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", placeSlider);
  window.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <main class="comb-constructor">
    <header class="comb-constructor__header">
      <div class="comb-constructor__heading">
        <h1 class="comb-constructor__title">
          {{ task.metadata.name.trim() || "Новая задача" }}
        </h1>
        <span class="comb-constructor__status">
          <span
            :key="savePulse"
            class="comb-constructor__save-dot"
            :class="{ 'comb-constructor__save-dot--off': !isDraftSaved }"
          />
          {{ isDraftSaved ? "Черновик сохраняется в браузере" : "Не удалось сохранить черновик" }}
        </span>
      </div>

      <nav class="comb-constructor__tabs" role="tablist" aria-label="Этапы создания задачи">
        <span
          class="comb-constructor__tab-slider"
          :style="{ transform: `translateX(${slider.x}px)`, width: `${slider.width}px` }"
        />
        <button
          v-for="tab in tabs"
          :key="tab.id"
          :ref="(el) => setTabButton(tab.id, el)"
          type="button"
          role="tab"
          class="comb-constructor__tab"
          :class="{ 'comb-constructor__tab--active': activeTab === tab.id }"
          :aria-selected="activeTab === tab.id"
          @click="activeTab = tab.id"
        >
          <svg
            v-if="tab.id === 'student'"
            class="comb-constructor__tab-icon"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path d="M1.5 8 C4 3.5, 12 3.5, 14.5 8 C12 12.5, 4 12.5, 1.5 8 Z" />
            <circle cx="8" cy="8" r="2" />
          </svg>
          <svg
            v-else-if="tab.id === 'model' && fullJsonError"
            class="comb-constructor__tab-icon comb-constructor__tab-icon--error"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="6.5" />
            <path d="M8 5 V8.5 M8 11 H8.01" />
          </svg>
          <svg
            v-else-if="tabDoneMap[tab.id]"
            class="comb-constructor__tab-icon comb-constructor__tab-icon--done"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="6.5" />
            <path d="M5 8.2 L7.2 10.4 L11 6" />
          </svg>
          <svg v-else class="comb-constructor__tab-icon" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="5.5" stroke-dasharray="3 2.2" />
          </svg>
          <span>{{ tab.title }}</span>
        </button>
      </nav>

      <div
        v-if="isClearing"
        class="comb-constructor__actions"
        role="group"
        aria-label="Подтверждение очистки"
      >
        <span class="comb-constructor__confirm">Очистить черновик?</span>
        <UiButton variant="danger" size="sm" @click="clearDraftWithUndo">Да, очистить</UiButton>
        <UiButton size="sm" @click="isClearing = false">Отмена</UiButton>
      </div>

      <div v-else class="comb-constructor__actions">
        <UiButton size="sm" @click="isClearing = true">Очистить</UiButton>

        <label class="comb-constructor__file-btn" title="Поддерживаются JSON и Legacy XML">
          <UiIcon name="library" :size="14" />
          <span>Импорт JSON / XML</span>
          <input
            type="file"
            accept=".json,.xml,application/json,application/xml,text/xml"
            hidden
            @change="onFileSelected"
          />
        </label>

        <UiButton size="sm" @click="downloadTaskJson">Скачать JSON</UiButton>

        <UiButton size="sm" variant="primary" title="Ctrl+Enter" @click="saveToDatabase">
          <UiIcon name="check" :size="14" />
          <span>{{ isExistingInDb ? "Обновить в базе" : "Сохранить в базу" }}</span>
          <span
            v-if="isExistingInDb && hasUnsavedDbChanges"
            class="comb-constructor__unsaved-dot"
            title="Есть несохранённые изменения в базе"
          />
        </UiButton>
      </div>
    </header>

    <div
      v-if="alertError"
      class="comb-constructor__notice comb-constructor__notice--error"
      role="alert"
    >
      {{ alertError }}
    </div>
    <div
      v-else-if="alertSuccess"
      class="comb-constructor__notice comb-constructor__notice--ok"
      role="status"
    >
      {{ alertSuccess }}
    </div>

    <div
      class="comb-constructor__body"
      :class="{ 'comb-constructor__body--full': activeTab === 'model' }"
    >
      <CombMainTab
        v-if="activeTab === 'main'"
        v-model:name="task.metadata.name"
        v-model:category="task.metadata.category"
        v-model:tags-raw="tagsRaw"
        v-model:desc="task.metadata.desc"
        :existing-categories="existingCategories"
        :readiness-items="readinessItems"
        :readiness-percent="readinessPercent"
        @navigate-tab="activeTab = $event"
      />

      <CombModelTab
        v-else-if="activeTab === 'model'"
        v-model:mode="modelPaneMode"
        v-model:full-json-text="fullJsonText"
        :task="task"
        :selected-ids="selectedIds"
        :selected-items="selectedItems"
        :primary-target="primaryTarget"
        :selected-node="selectedNode"
        :set-metrics="setMetrics"
        :collapsed-ids="collapsedIds"
        :can-undo="canUndo"
        :can-redo="canRedo"
        :full-json-error="fullJsonError"
        :is-running="isRunning"
        :runner-stats="runnerStats"
        :runner-error="runnerError"
        @node-click="handleNodeClick"
        @select-single="selectSingle"
        @toggle-collapse="toggleCollapse"
        @collapse-all="collapseAllInTree"
        @expand-all="expandAllInTree"
        @move-step="moveSelectionStep"
        @arrow-horizontal="handleArrowHorizontal"
        @select-all="selectAllInActiveTree"
        @clear-selection="clearMultiSelection"
        @undo="undoTree"
        @redo="redoTree"
        @copy="copySelectedNode"
        @paste="pasteToSelectedNode"
        @duplicate="duplicateSelectedItems"
        @delete="deleteSelectedItems"
        @wrap-group="wrapSelectedGroup"
        @unwrap="unwrapPrimaryNode"
        @update-node="updateSelectedNode"
        @insert-verifier="onInsertRecipeVerifier"
        @quick-add-branch="onQuickAddBranch"
        @run-verification="runVerification"
      />

      <CombStudentTab
        v-else
        :task="task"
        :is-running="isRunning"
        :runner-error="runnerError"
        @run-verification="async (cb) => cb(await runVerification())"
      />
    </div>

    <div v-if="toast !== null" :key="toast.key" class="comb-constructor__toast" role="status">
      <span>{{ toast.text }}</span>
      <button
        v-if="toast.actionText !== ''"
        type="button"
        class="comb-constructor__toast-action"
        @click="runToastAction"
      >
        {{ toast.actionText }}
      </button>
      <button
        type="button"
        class="comb-constructor__toast-close"
        aria-label="Скрыть"
        @click="toast = null"
      >
        <UiIcon name="close" :size="14" />
      </button>
    </div>
  </main>
</template>

<style scoped>
.comb-constructor {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--color-page);
  color: var(--color-text);
  overflow: hidden;
}

.comb-constructor__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  flex-shrink: 0;
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  user-select: none;
}

.comb-constructor__heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  max-width: 260px;
  padding: var(--space-2) 0;
}

.comb-constructor__title {
  margin: 0;
  overflow: hidden;
  font-size: var(--font-size-md);
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.comb-constructor__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-muted);
  font-size: 12px;
  white-space: nowrap;
}

.comb-constructor__save-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-success);
  animation: comb-draft-pulse 850ms var(--ease-out);
}

.comb-constructor__save-dot--off {
  background: var(--color-danger);
  animation: none;
}

@keyframes comb-draft-pulse {
  0% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-success) 60%, transparent);
  }
  100% {
    box-shadow: 0 0 0 6px transparent;
  }
}

.comb-constructor__tabs {
  position: relative;
  display: flex;
  align-self: stretch;
  gap: var(--space-1);
}

.comb-constructor__tab-slider {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: var(--color-accent);
  transition:
    transform 320ms var(--ease-spring),
    width 320ms var(--ease-spring);
}

.comb-constructor__tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: var(--space-3);
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.comb-constructor__tab:hover,
.comb-constructor__tab--active {
  color: var(--color-text);
}

.comb-constructor__tab-icon {
  flex: none;
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.comb-constructor__tab-icon--done {
  stroke: var(--color-success);
  stroke-width: 1.8;
}

.comb-constructor__tab-icon--error {
  stroke: var(--color-danger);
  stroke-width: 1.8;
}

.comb-constructor__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
  padding: var(--space-2) 0;
}

.comb-constructor__confirm {
  font-size: var(--font-size-sm);
  font-weight: 600;
  white-space: nowrap;
}

.comb-constructor__file-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: 600;
  cursor: pointer;
}

.comb-constructor__file-btn:hover {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
}

.comb-constructor__unsaved-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.9;
}

.comb-constructor__notice {
  flex-shrink: 0;
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.comb-constructor__notice--error {
  background: color-mix(in srgb, var(--color-danger) 14%, transparent);
  color: var(--color-danger);
}

.comb-constructor__notice--ok {
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.comb-constructor__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.comb-constructor__body--full {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.comb-constructor__toast {
  position: fixed;
  bottom: var(--space-5);
  left: 50%;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  max-width: min(560px, calc(100vw - 32px));
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-text);
  color: var(--color-surface);
  box-shadow: var(--shadow-popover);
  font-size: var(--font-size-sm);
  font-weight: 600;
  transform: translateX(-50%);
}

.comb-constructor__toast-action {
  flex: none;
  padding: 4px 12px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-surface) 18%, transparent);
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.comb-constructor__toast-close {
  display: grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.comb-constructor__toast-close:hover {
  background: color-mix(in srgb, currentColor 14%, transparent);
}
</style>
