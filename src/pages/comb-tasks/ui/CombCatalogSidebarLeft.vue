<script setup lang="ts">
import { categoryColor } from "@/shared/lib/categoryColor";
import type { CombStatusFilter } from "../model/combTaskList";

defineProps<{
  categories: string[];
  activeCategory: string;
  activeStatus: CombStatusFilter;
}>();

const emit = defineEmits<{
  pickCategory: [category: string];
  pickStatus: [status: CombStatusFilter];
}>();

const statusOptions: Array<{ value: CombStatusFilter; label: string }> = [
  { value: "all", label: "Все" },
  { value: "unsolved", label: "Нерешённые" },
  { value: "solved", label: "Решённые" },
];

function catClass(cat: string): string {
  return `comb-cat-${categoryColor(cat)}`;
}
</script>

<template>
  <aside class="comb-side-left" aria-label="Фильтры и категории">
    <section class="comb-side-left__group">
      <p class="comb-side-left__title">Категории</p>
      <ul class="comb-side-left__list">
        <li>
          <button
            type="button"
            class="comb-side-left__cat-btn"
            :class="{ 'comb-side-left__cat-btn--active': activeCategory === '' }"
            :aria-pressed="activeCategory === ''"
            @click="emit('pickCategory', '')"
          >
            <svg class="comb-side-left__all-icon" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="4" cy="4" r="2" />
              <circle cx="12" cy="4" r="2" />
              <circle cx="4" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
            </svg>
            <span>Все задачи</span>
          </button>
        </li>

        <li v-for="cat in categories" :key="cat">
          <button
            type="button"
            class="comb-side-left__cat-btn"
            :class="[catClass(cat), { 'comb-side-left__cat-btn--active': activeCategory === cat }]"
            :aria-pressed="activeCategory === cat"
            :title="cat"
            @click="emit('pickCategory', cat)"
          >
            <span class="comb-side-left__dot" aria-hidden="true" />
            <span class="comb-side-left__cat-text">{{ cat }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section class="comb-side-left__card">
      <p class="comb-side-left__title">Статус</p>
      <div class="comb-side-left__status-list">
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          type="button"
          class="comb-side-left__status-btn"
          :class="{ 'comb-side-left__status-btn--active': activeStatus === opt.value }"
          @click="emit('pickStatus', opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </section>

    <section class="comb-side-left__card">
      <p class="comb-side-left__title">Обозначения</p>
      <div class="comb-side-left__legend-row">
        <span class="comb-side-left__mark comb-side-left__mark--solved">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
          </svg>
          Задача решена
        </span>
      </div>
      <div class="comb-side-left__legend-row">
        <span class="comb-side-left__mark comb-side-left__mark--tried">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="3" />
          </svg>
          Были попытки
        </span>
      </div>
    </section>
  </aside>
</template>

<style scoped>
.comb-side-left {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  user-select: none;
}

.comb-side-left__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.comb-side-left__title {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.comb-side-left__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.comb-side-left__cat-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: 34px;
  padding: 0 var(--space-3);
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    padding-left var(--duration) var(--ease-spring);
}

.comb-side-left__cat-btn::before {
  content: "";
  position: absolute;
  top: 7px;
  bottom: 7px;
  left: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--color-accent);
  transform: scaleY(0);
  transition: transform var(--duration) var(--ease-spring);
}

.comb-side-left__cat-btn:hover {
  padding-left: calc(var(--space-3) + 3px);
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.comb-side-left__cat-btn--active {
  background: var(--color-accent-muted);
  color: var(--color-text);
  font-weight: 700;
}

.comb-side-left__cat-btn--active::before {
  transform: scaleY(1);
}

.comb-side-left__all-icon {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  fill: var(--color-accent);
}

.comb-side-left__dot {
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  border: 2px solid var(--cat, var(--color-accent));
  border-radius: 50%;
  transition: transform var(--duration) var(--ease-spring);
}

.comb-side-left__cat-btn:hover .comb-side-left__dot,
.comb-side-left__cat-btn--active .comb-side-left__dot {
  background: var(--cat, var(--color-accent));
  transform: scale(1.18);
}

.comb-side-left__cat-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.comb-side-left__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.comb-side-left__status-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.comb-side-left__status-btn {
  padding: 5px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.comb-side-left__status-btn:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.comb-side-left__status-btn--active {
  border-color: color-mix(in srgb, var(--color-accent) 40%, transparent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.comb-side-left__legend-row {
  display: flex;
  align-items: center;
}

.comb-side-left__mark {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px 2px 5px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.comb-side-left__mark svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.comb-side-left__mark--solved {
  background: color-mix(in srgb, var(--color-success) 18%, transparent);
  color: var(--color-success);
}

.comb-side-left__mark--tried {
  background: color-mix(in srgb, var(--color-accent-secondary) 20%, transparent);
  color: var(--color-accent-secondary);
}

.comb-side-left__mark--tried svg {
  fill: currentColor;
}

.comb-cat-0 {
  --cat: var(--color-accent);
}
.comb-cat-1 {
  --cat: var(--color-accent-secondary);
}
.comb-cat-2 {
  --cat: var(--color-success);
}
.comb-cat-3 {
  --cat: #14b8a6;
}
.comb-cat-4 {
  --cat: #84cc16;
}
.comb-cat-5 {
  --cat: #06b6d4;
}
</style>
