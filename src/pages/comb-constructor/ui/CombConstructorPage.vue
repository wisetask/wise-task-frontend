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
import { UiButton, UiIcon } from "@/shared/ui";
import { useCombConstructor, type CombConstructorTab } from "../model/useCombConstructor";
import CombMainTab from "./CombMainTab.vue";
import CombModelTab from "./CombModelTab.vue";
import CombStudentTab from "./CombStudentTab.vue";

const {
  activeTab,
  task,
  tagsRaw,
  selectedTarget,
  selectedNode,
  updateSelectedNode,
  modelPaneMode,
  fullJsonText,
  fullJsonError,
  alertError,
  alertSuccess,
  isRunning,
  runnerStats,
  runnerError,
  existingCategories,
  isExistingInDb,
  readinessItems,
  readinessPercent,
  resetToNewTask,
  importFromJsonFile,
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

watch(activeTab, () => nextTick(placeSlider));

onMounted(() => {
  nextTick(placeSlider);
  window.addEventListener("resize", placeSlider);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", placeSlider);
});

async function onJsonFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  await importFromJsonFile(file);
  input.value = "";
}
</script>

<template>
  <main class="comb-constructor">
    <header class="comb-constructor__header">
      <div class="comb-constructor__heading">
        <h1 class="comb-constructor__title">
          {{ task.metadata.name.trim() || "Новая задача" }}
        </h1>
        <span class="comb-constructor__subtitle">Конструктор задач по комбинаторике</span>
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

      <div class="comb-constructor__actions">
        <UiButton size="sm" @click="resetToNewTask">Новая</UiButton>

        <label class="comb-constructor__file-btn">
          <UiIcon name="library" :size="14" />
          <span>Загрузить JSON</span>
          <input type="file" accept=".json,application/json" hidden @change="onJsonFileSelected" />
        </label>

        <UiButton size="sm" @click="downloadTaskJson">Скачать JSON</UiButton>

        <UiButton size="sm" variant="primary" @click="saveToDatabase">
          <UiIcon name="check" :size="14" />
          <span>{{ isExistingInDb ? "Обновить в базе" : "Сохранить в базу" }}</span>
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
        :selected-target="selectedTarget"
        :selected-node="selectedNode"
        :full-json-error="fullJsonError"
        :is-running="isRunning"
        :runner-stats="runnerStats"
        :runner-error="runnerError"
        @select-target="selectedTarget = $event"
        @update-node="updateSelectedNode"
        @run-verification="runVerification"
      />

      <CombStudentTab
        v-else
        :task="task"
        :is-running="isRunning"
        @run-verification="async (cb) => cb(await runVerification())"
      />
    </div>
  </main>
</template>

<style scoped>
.comb-constructor {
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

.comb-constructor__subtitle {
  color: var(--color-text-muted);
  font-size: 12px;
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

.comb-constructor__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
  padding: var(--space-2) 0;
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
</style>
