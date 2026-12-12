<script setup lang="ts">
import { computed } from "vue";
import { UiTextArea, UiTextField } from "@/shared/ui";
import type { CombConstructorTab } from "../model/useCombConstructor";

const props = defineProps<{
  existingCategories: string[];
  readinessItems: Array<{ id: string; text: string; isDone: boolean; tab: CombConstructorTab }>;
  readinessPercent: number;
}>();

const name = defineModel<string>("name", { required: true });
const category = defineModel<string>("category", { default: "" });
const tagsRaw = defineModel<string>("tagsRaw", { default: "" });
const desc = defineModel<string>("desc", { required: true });

const emit = defineEmits<{
  navigateTab: [tab: CombConstructorTab];
}>();

const RING_RADIUS = 30;
const ringCircumference = 2 * Math.PI * RING_RADIUS;
const ringOffset = computed(
  () => ringCircumference * (1 - Math.min(Math.max(props.readinessPercent, 0), 100) / 100),
);
const isReady = computed(() => props.readinessPercent === 100);
</script>

<template>
  <div class="comb-main-tab">
    <div class="comb-main-tab__sheet">
      <div class="comb-main-tab__field">
        <UiTextField
          v-model="name"
          label="Название задачи"
          placeholder="Например: Задача 2-1. Сумма очков на кубиках"
          required
        />
      </div>

      <div class="comb-main-tab__field">
        <UiTextField
          v-model="category"
          label="Категория"
          placeholder="Сочетания, Перестановки, Кубики..."
          required
        />
        <div v-if="existingCategories.length > 0" class="comb-main-tab__chips">
          <button
            v-for="cat in existingCategories"
            :key="cat"
            type="button"
            class="comb-main-tab__chip"
            :class="{ 'comb-main-tab__chip--active': category === cat }"
            @click="category = cat"
          >
            {{ cat }}
          </button>
        </div>
      </div>

      <div class="comb-main-tab__field">
        <UiTextField
          v-model="tagsRaw"
          label="Теги (через запятую)"
          placeholder="кубики, перебор, базовый"
        />
      </div>

      <div class="comb-main-tab__field">
        <UiTextArea
          v-model="desc"
          label="Формулировка задачи"
          :rows="5"
          placeholder="Опишите условие задачи, которое увидит студент..."
          required
        />
      </div>
    </div>

    <aside class="comb-main-tab__side">
      <section class="comb-main-tab__card" :class="{ 'comb-main-tab__card--ready': isReady }">
        <div class="comb-main-tab__readiness-head">
          <div class="comb-main-tab__ring">
            <svg viewBox="0 0 76 76" aria-hidden="true">
              <circle class="comb-main-tab__ring-track" cx="38" cy="38" :r="RING_RADIUS" />
              <circle
                class="comb-main-tab__ring-bar"
                cx="38"
                cy="38"
                :r="RING_RADIUS"
                :stroke-dasharray="ringCircumference"
                :stroke-dashoffset="ringOffset"
              />
            </svg>
            <span class="comb-main-tab__percent">{{ readinessPercent }}%</span>
          </div>
          <div class="comb-main-tab__readiness-info">
            <h2 class="comb-main-tab__side-title">Готовность задачи</h2>
            <span class="comb-main-tab__sub">
              {{ isReady ? "Можно сохранять" : "Поэтапная проверка" }}
            </span>
          </div>
        </div>

        <ul class="comb-main-tab__checklist">
          <li v-for="item in readinessItems" :key="item.id">
            <button
              type="button"
              class="comb-main-tab__check-btn"
              :class="{ 'comb-main-tab__check-btn--done': item.isDone }"
              @click="emit('navigateTab', item.tab)"
            >
              <svg
                v-if="item.isDone"
                class="comb-main-tab__check-icon"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="M3 8.5 L6.5 12 L13 4.5" />
              </svg>
              <svg v-else class="comb-main-tab__check-icon" viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8" r="5.5" />
              </svg>
              <span>{{ item.text }}</span>
            </button>
          </li>
        </ul>
      </section>

      <section class="comb-main-tab__card comb-main-tab__preview">
        <span class="comb-main-tab__side-title">Карточка в каталоге</span>
        <span class="comb-main-tab__badge">
          {{ category?.trim() || "Без категории" }}
        </span>
        <h3 class="comb-main-tab__preview-name">
          {{ name.trim() || "Новая задача" }}
        </h3>
        <p class="comb-main-tab__preview-desc">
          {{ desc.trim() || "Здесь появится текст условия задачи..." }}
        </p>
      </section>
    </aside>
  </div>
</template>

<style scoped>
.comb-main-tab {
  display: grid;
  grid-template-columns: minmax(0, 680px) minmax(280px, 340px);
  justify-content: center;
  align-items: start;
  gap: var(--space-5);
  padding: var(--space-5) var(--space-4);
}

.comb-main-tab__sheet,
.comb-main-tab__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.comb-main-tab__card--ready {
  border-color: color-mix(in srgb, var(--color-success) 55%, var(--color-border));
}

.comb-main-tab__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: var(--space-2);
}

.comb-main-tab__chip {
  padding: 3px 10px;
  border: 1px dashed var(--color-border);
  border-radius: 999px;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.comb-main-tab__chip:hover,
.comb-main-tab__chip--active {
  border-style: solid;
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.comb-main-tab__side {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.comb-main-tab__readiness-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  user-select: none;
}

.comb-main-tab__ring {
  position: relative;
  flex: none;
  width: 68px;
  height: 68px;
}

.comb-main-tab__ring svg {
  display: block;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.comb-main-tab__ring-track,
.comb-main-tab__ring-bar {
  fill: none;
  stroke-width: 7;
}

.comb-main-tab__ring-track {
  stroke: var(--color-surface-hover);
}

.comb-main-tab__ring-bar {
  stroke: var(--color-accent);
  stroke-linecap: round;
  transition:
    stroke-dashoffset 500ms var(--ease-out),
    stroke 300ms var(--ease-out);
}

.comb-main-tab__card--ready .comb-main-tab__ring-bar {
  stroke: var(--color-success);
}

.comb-main-tab__percent {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: var(--font-size-md);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.comb-main-tab__readiness-info {
  min-width: 0;
}

.comb-main-tab__side-title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: 700;
  user-select: none;
}

.comb-main-tab__sub {
  color: var(--color-text-muted);
  font-size: 12px;
}

.comb-main-tab__card--ready .comb-main-tab__sub {
  color: var(--color-success);
  font-weight: 600;
}

.comb-main-tab__checklist {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.comb-main-tab__check-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  text-align: left;
  cursor: pointer;
}

.comb-main-tab__check-btn:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.comb-main-tab__check-btn--done {
  color: var(--color-text);
}

.comb-main-tab__check-icon {
  flex: none;
  width: 15px;
  height: 15px;
  fill: none;
  stroke: var(--color-text-muted);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.comb-main-tab__check-btn--done .comb-main-tab__check-icon {
  stroke: var(--color-success);
  stroke-width: 2;
}

.comb-main-tab__preview {
  gap: var(--space-2);
  border-top: 3px solid var(--color-accent);
}

.comb-main-tab__badge {
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: 700;
}

.comb-main-tab__preview-name {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.comb-main-tab__preview-desc {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

@media (max-width: 960px) {
  .comb-main-tab {
    grid-template-columns: 1fr;
  }
}
</style>
