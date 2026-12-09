<script setup lang="ts">
import { UiButton, UiTextField } from "@/shared/ui";
import { onBeforeUnmount, ref, watch } from "vue";
import {
  changeCondition,
  comparisonSigns,
  conditionError,
  moveCondition,
  propertyValues,
  removeCondition,
  type TaskCondition,
} from "../model/taskCondition";
import type { PluginType } from "../model/plugin";
import { CONDITION_DRAG_TYPE, PLUGIN_DRAG_TYPE, pluginTypeTitle } from "../model/pluginType";
import PluginTypeIcon from "./PluginTypeIcon.vue";

const conditions = defineModel<TaskCondition[]>({ required: true });
const props = defineProps<{ dropZone?: HTMLElement | null }>();
const emit = defineEmits<{
  "drop-plugin": [pluginId: string, index: number];
  "drag-over-change": [isDragOver: boolean];
}>();
const draggedIndex = ref<number | null>(null);
const dropIndex = ref<number | null>(null);
const conditionsList = ref<HTMLElement | null>(null);

function typeClass(type: PluginType): string {
  if (type === "GRAPH_CHARACTERISTIC") {
    return "condition--number";
  }
  if (type === "GRAPH_NEW_GRAPH") {
    return "condition--graph";
  }
  return "condition--property";
}

function isPluginDrag(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes(PLUGIN_DRAG_TYPE);
}

function handleConditionsDragOver(event: DragEvent) {
  if (isPluginDrag(event)) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
    autoScrollConditions(event);
    dropIndex.value = getDropPosition(event);
    emit("drag-over-change", true);
    return;
  }
  if (draggedIndex.value !== null) {
    setDropPosition(event);
    emit("drag-over-change", true);
  }
}

function handleConditionsDragLeave(event: DragEvent) {
  const wrapper = event.currentTarget as HTMLElement;
  const nextTarget = event.relatedTarget as Node | null;
  if (nextTarget && wrapper.contains(nextTarget)) {
    return;
  }
  emit("drag-over-change", false);
}

function handleConditionsDrop(event: DragEvent) {
  if (isPluginDrag(event)) {
    event.preventDefault();
    event.stopPropagation();
    const pluginId = event.dataTransfer?.getData(PLUGIN_DRAG_TYPE);
    if (pluginId) {
      const index = dropIndex.value ?? getDropPosition(event);
      emit("drop-plugin", pluginId, index);
    }
    resetDrag();
    return;
  }
  dropCondition(event);
}

function startConditionDrag(event: DragEvent, index: number) {
  draggedIndex.value = index;
  const dt = event.dataTransfer;
  if (!dt) return;
  dt.effectAllowed = "move";
  dt.setData(CONDITION_DRAG_TYPE, String(index));
}

function getDropPosition(event: DragEvent): number {
  const container = conditionsList.value;
  if (!container) {
    return conditions.value.length;
  }
  const cards = container.querySelectorAll<HTMLElement>(".condition");
  if (cards.length === 0) {
    return 0;
  }
  const firstRect = cards[0].getBoundingClientRect();
  if (event.clientY < firstRect.top) {
    return 0;
  }
  for (let index = 0; index < cards.length; index += 1) {
    const rect = cards[index].getBoundingClientRect();
    const center = rect.top + rect.height / 2;
    if (event.clientY < center) {
      return index;
    }
  }
  return cards.length;
}

function autoScrollConditions(event: DragEvent) {
  const element = event.currentTarget as HTMLElement;
  const scrollContainer = findScrollableParent(element);
  if (!scrollContainer) {
    return;
  }
  const rect = scrollContainer.getBoundingClientRect();
  const edgeSize = 80;
  const scrollStep = 20;
  if (event.clientY < rect.top + edgeSize) {
    scrollContainer.scrollTop -= scrollStep;
  } else if (event.clientY > rect.bottom - edgeSize) {
    scrollContainer.scrollTop += scrollStep;
  }
}

function findScrollableParent(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement;
  while (parent) {
    const { overflowY } = window.getComputedStyle(parent);
    const isScrollable = ["auto", "scroll", "overlay"].includes(overflowY);
    if (isScrollable && parent.scrollHeight > parent.clientHeight) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function setDropPosition(event: DragEvent) {
  if (draggedIndex.value === null) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = "move";
  }
  autoScrollConditions(event);
  dropIndex.value = getDropPosition(event);
}

function dropCondition(event: DragEvent) {
  if (draggedIndex.value === null) {
    return;
  }
  if (isPluginDrag(event)) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const from = draggedIndex.value;
  const insertionIndex = getDropPosition(event);
  const to = from < insertionIndex ? insertionIndex - 1 : insertionIndex;
  if (from !== to) {
    conditions.value = moveCondition(conditions.value, from, to);
  }
  resetDrag();
}

function resetDrag() {
  draggedIndex.value = null;
  dropIndex.value = null;
  emit("drag-over-change", false);
}

function onDropZoneDragOver(event: Event) {
  handleConditionsDragOver(event as DragEvent);
}

function onDropZoneDragLeave(event: Event) {
  handleConditionsDragLeave(event as DragEvent);
}

function onDropZoneDrop(event: Event) {
  handleConditionsDrop(event as DragEvent);
}

function addDropZoneListeners(element: HTMLElement) {
  element.addEventListener("dragover", onDropZoneDragOver);
  element.addEventListener("dragleave", onDropZoneDragLeave);
  element.addEventListener("drop", onDropZoneDrop);
}

function removeDropZoneListeners(element: HTMLElement) {
  element.removeEventListener("dragover", onDropZoneDragOver);
  element.removeEventListener("dragleave", onDropZoneDragLeave);
  element.removeEventListener("drop", onDropZoneDrop);
}

watch(
  () => props.dropZone,
  (element, previousElement) => {
    if (previousElement) {
      removeDropZoneListeners(previousElement);
    }

    if (element) {
      addDropZoneListeners(element);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (props.dropZone) {
    removeDropZoneListeners(props.dropZone);
  }
});
</script>

<template>
  <div ref="conditionsList" class="conditions-wrapper">
    <div v-if="conditions.length === 0" class="empty">
      <svg class="empty__picture" viewBox="0 0 120 64" aria-hidden="true">
        <path class="empty__edge" d="M20 44 L60 16 L100 44 Z" />
        <circle class="empty__vertex" cx="20" cy="44" r="7" />
        <circle class="empty__vertex" cx="60" cy="16" r="7" />
        <circle class="empty__vertex" cx="100" cy="44" r="7" />
      </svg>
      <p class="empty__text">Условий пока нет. Добавьте проверку из списка плагинов</p>
    </div>
    <TransitionGroup v-else tag="div" name="condition" class="conditions">
      <fieldset
        v-for="(condition, index) in conditions"
        :key="condition.id"
        class="condition"
        :class="[
          typeClass(condition.pluginType),
          {
            'condition--dragging': draggedIndex === index,
            'condition--drop-before': dropIndex === index,
            'condition--drop-after': dropIndex === index + 1,
          },
        ]"
      >
        <legend class="condition__legend">
          <span
            class="condition__drag-handle"
            draggable="true"
            aria-label="Переместить условие"
            title="Перетащить условие"
            @dragstart="startConditionDrag($event, index)"
            @dragend="resetDrag"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="5" cy="4" r="1" />
              <circle cx="11" cy="4" r="1" />
              <circle cx="5" cy="8" r="1" />
              <circle cx="11" cy="8" r="1" />
              <circle cx="5" cy="12" r="1" />
              <circle cx="11" cy="12" r="1" />
            </svg>
          </span>
          <PluginTypeIcon :type="condition.pluginType" />
          <span class="condition__number">{{ index + 1 }}.</span>
          {{ condition.pluginName }}
        </legend>
        <span class="condition__type">{{ pluginTypeTitle(condition.pluginType) }}</span>
        <div v-if="condition.pluginType === 'GRAPH_CHARACTERISTIC'" class="comparison">
          <label>
            Знак
            <select
              :value="condition.sign"
              @change="
                conditions = changeCondition(conditions, index, {
                  sign: ($event.target as HTMLSelectElement).value,
                })
              "
            >
              <option v-for="sign in comparisonSigns" :key="sign">{{ sign }}</option>
            </select>
          </label>
          <UiTextField
            label="Значение"
            :model-value="condition.value"
            :error="conditionError(condition, 'value')"
            @update:model-value="conditions = changeCondition(conditions, index, { value: $event })"
          />
        </div>
        <label v-else>
          Результат проверки
          <select
            :value="condition.value"
            @change="
              conditions = changeCondition(conditions, index, {
                value: ($event.target as HTMLSelectElement).value,
              })
            "
          >
            <option v-for="value in propertyValues" :key="value">{{ value }}</option>
          </select>
        </label>
        <UiTextField
          label="Текст ошибки"
          hint="Студент увидит его, если проверка не пройдёт"
          :model-value="condition.mistakeText"
          :error="conditionError(condition, 'mistakeText')"
          @update:model-value="
            conditions = changeCondition(conditions, index, { mistakeText: $event })
          "
        />
        <div class="actions">
          <UiButton
            size="sm"
            :disabled="index === 0"
            @click="conditions = moveCondition(conditions, index, index - 1)"
          >
            <svg class="actions__icon" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 13 V3 M4 7 L8 3 L12 7" />
            </svg>
            Выше
          </UiButton>
          <UiButton
            size="sm"
            :disabled="index === conditions.length - 1"
            @click="conditions = moveCondition(conditions, index, index + 1)"
          >
            <svg class="actions__icon" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 3 V13 M4 9 L8 13 L12 9" />
            </svg>
            Ниже
          </UiButton>
          <UiButton
            size="sm"
            variant="danger"
            class="actions__remove"
            @click="conditions = removeCondition(conditions, index)"
          >
            <svg class="actions__icon" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 4.5 H13 M6.5 4.5 V3 H9.5 V4.5 M4.5 4.5 L5.2 13 H10.8 L11.5 4.5" />
            </svg>
            Удалить
          </UiButton>
        </div>
      </fieldset>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.conditions {
  position: relative;
  display: grid;
  flex: 1;
  min-height: 0;
  align-content: start;
  gap: var(--space-3);
}

.condition {
  --type: var(--color-success);

  position: relative;
  display: grid;
  gap: var(--space-3);
  min-width: 0;
  margin: 0;
  padding: var(--space-3) var(--space-4) var(--space-4);
  border: 1px solid var(--color-border);
  border-left: 4px solid var(--type);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  transition:
    border-color var(--duration) var(--ease-out),
    box-shadow var(--duration) var(--ease-out);
}

.condition:focus-within {
  border-color: color-mix(in srgb, var(--type) 50%, var(--color-border));
  border-left-color: var(--type);
  box-shadow: var(--shadow-popover);
}

.condition--dragging {
  opacity: 0.45;
  cursor: grabbing;
}

.condition--drop-before::before,
.condition--drop-after::after {
  content: "";
  position: absolute;
  right: var(--space-3);
  left: var(--space-3);
  height: 3px;
  border-radius: 999px;
  background: var(--color-focus);
  pointer-events: none;
  z-index: 1;
}

.condition--drop-before::before {
  top: -7px;
}

.condition--drop-after::after {
  bottom: -7px;
}

.condition--number {
  --type: var(--color-accent);
}

.condition--graph {
  --type: var(--graph-active);
}

.condition__legend {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 2px var(--space-3) 2px var(--space-2);
  border-radius: 999px;
  background: color-mix(in srgb, var(--type) 12%, var(--color-surface));
  font-weight: 600;
}

.condition__drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  padding: 3px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  cursor: grab;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.condition__drag-handle:hover {
  background: var(--color-surface);
  color: var(--color-text);
}

.condition__drag-handle:active {
  cursor: grabbing;
}

.condition__drag-handle svg {
  width: 16px;
  height: 16px;
  fill: currentColor;
}

.condition__legend .plugin-type-icon {
  width: 18px;
  height: 18px;
  color: var(--type);
}

.condition__number {
  color: var(--type);
}

.condition__type {
  position: absolute;
  top: var(--space-2);
  right: var(--space-3);
  color: var(--type);
  font-size: 12px;
  font-weight: 600;
}

.comparison {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--space-3);
}

label {
  display: grid;
  justify-items: start;
  gap: var(--space-1);
  font-size: var(--font-size-md);
  font-weight: 500;
}

select {
  min-height: var(--control-height-md);
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  transition: border-color var(--duration-fast) var(--ease-out);
}

select:hover {
  border-color: var(--type);
}

select:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -1px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.actions__remove {
  margin-left: auto;
}

.actions__icon {
  width: 14px;
  height: 14px;
  margin-right: 4px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  vertical-align: -2px;
}

.empty {
  display: grid;
  flex: 1;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-4);
  border: 1.5px dashed var(--color-border);
  border-radius: var(--radius-lg);
  text-align: center;
}

.empty__picture {
  width: 120px;
  height: 64px;
}

.empty__edge {
  fill: none;
  stroke: var(--color-border);
  stroke-width: 2;
  stroke-dasharray: 6 6;
  animation: empty-march 1.6s linear infinite;
}

.empty__vertex {
  fill: var(--color-surface);
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
}

.empty__text {
  margin: 0;
  color: var(--color-text-muted);
}

.condition-enter-active {
  animation: condition-in 520ms var(--ease-spring);
}

.condition-leave-active {
  position: absolute;
  right: 0;
  left: 0;
  transition:
    opacity var(--duration) var(--ease-out),
    transform var(--duration) var(--ease-out);
}

.condition-leave-to {
  opacity: 0;
  transform: translateX(24px) scale(0.97);
}

.condition-move {
  transition: transform 360ms var(--ease-out);
}

.conditions-wrapper {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 120px;
  min-width: 0;
  width: 100%;
  padding: var(--space-2);
}

@keyframes condition-in {
  0% {
    opacity: 0;
    transform: translateY(-10px) scale(0.96);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--type) 40%, transparent);
  }
  60% {
    opacity: 1;
    box-shadow: 0 0 0 8px color-mix(in srgb, var(--type) 0%, transparent);
  }
  100% {
    transform: none;
  }
}

@keyframes empty-march {
  to {
    stroke-dashoffset: -24;
  }
}
</style>
