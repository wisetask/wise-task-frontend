<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Matrix } from "@/entities/relation";
import { UiButton } from "@/shared/ui";
import { findViolation, type Violation } from "../lib/relationExplain";
import {
  emptyGuesses,
  gradeGuesses,
  gradesText,
  propertyHolds,
  PROPERTIES,
  type Grade,
  type Guess,
  type PropertyId,
} from "../lib/relationStudy";

const props = defineProps<{ matrix: Matrix }>();

const emit = defineEmits<{ explain: [violation: Violation | null] }>();

const guesses = ref<Record<PropertyId, Guess>>(emptyGuesses());
const grades = ref<Record<PropertyId, Grade> | null>(null);
const explained = ref<Violation | null>(null);

const hasGuess = computed(() => {
  for (const property of PROPERTIES) {
    if (guesses.value[property.id] !== "") {
      return true;
    }
  }
  return false;
});

const summary = computed(() => (grades.value === null ? "" : gradesText(grades.value)));

watch(
  () => props.matrix,
  () => {
    guesses.value = emptyGuesses();
    grades.value = null;
    explained.value = null;
  },
);

function showExplain(violation: Violation | null) {
  explained.value = violation;
  emit("explain", violation);
}

function choose(id: PropertyId, guess: Guess) {
  const next = emptyGuesses();
  for (const property of PROPERTIES) {
    next[property.id] = guesses.value[property.id];
  }
  next[id] = next[id] === guess ? "" : guess;
  guesses.value = next;
  grades.value = null;
  showExplain(null);
}

function check() {
  grades.value = gradeGuesses(props.matrix, guesses.value);
}

function gradeOf(id: PropertyId): Grade | "" {
  return grades.value === null ? "" : grades.value[id];
}

function canExplain(id: PropertyId): boolean {
  return grades.value !== null && !propertyHolds(props.matrix, id);
}

function isExplained(id: PropertyId): boolean {
  return explained.value !== null && explained.value.property === id;
}

function toggleExplain(id: PropertyId) {
  if (isExplained(id)) {
    showExplain(null);
    return;
  }
  showExplain(findViolation(props.matrix, id));
}
</script>

<template>
  <section class="properties" aria-labelledby="relation-properties-title">
    <div class="properties__head">
      <h2 id="relation-properties-title" class="properties__title">Свойства отношения</h2>
      <span class="properties__hint">Посмотрите на граф и матрицу A</span>
    </div>
    <ul class="properties__list">
      <li
        v-for="property in PROPERTIES"
        :key="property.id"
        class="properties__item"
        :class="gradeOf(property.id) === '' ? '' : 'properties__item--' + gradeOf(property.id)"
      >
        <div class="properties__text">
          <span class="properties__name">{{ property.title }}</span>
          <span class="properties__rule">{{ property.rule }}</span>
          <span v-if="isExplained(property.id) && explained !== null" class="properties__why">
            {{ explained.text }}
          </span>
          <button
            v-if="canExplain(property.id)"
            type="button"
            class="properties__explain"
            :aria-pressed="isExplained(property.id)"
            @click="toggleExplain(property.id)"
          >
            {{ isExplained(property.id) ? "Скрыть" : "Где нарушено?" }}
          </button>
        </div>
        <div class="properties__choice" role="group" :aria-label="property.title">
          <button
            type="button"
            class="properties__button"
            :aria-pressed="guesses[property.id] === 'yes'"
            @click="choose(property.id, 'yes')"
          >
            Да
          </button>
          <button
            type="button"
            class="properties__button"
            :aria-pressed="guesses[property.id] === 'no'"
            @click="choose(property.id, 'no')"
          >
            Нет
          </button>
        </div>
      </li>
    </ul>
    <div class="properties__footer">
      <UiButton size="sm" :disabled="!hasGuess" @click="check">Проверить свойства</UiButton>
      <span v-if="summary !== ''" class="properties__summary" role="status">{{ summary }}</span>
    </div>
  </section>
</template>

<style scoped>
.properties {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.properties__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-1) var(--space-3);
}

.properties__title {
  margin: 0;
  font-size: var(--font-size-md);
}

.properties__hint {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.properties__list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.properties__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  transition:
    background-color var(--duration) var(--ease-out),
    border-color var(--duration) var(--ease-out);
}

.properties__item--right {
  border-color: var(--graph-green-stroke);
  background: var(--graph-green-fill);
}

.properties__item--wrong {
  border-color: var(--graph-red-stroke);
  background: var(--graph-red-fill);
}

.properties__text {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.properties__name {
  font-weight: 600;
}

.properties__rule {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.properties__choice {
  display: inline-flex;
  flex: none;
  gap: 4px;
}

.properties__button {
  min-width: 44px;
  height: 30px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.properties__button[aria-pressed="true"] {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-weight: 700;
}

.properties__button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.properties__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.properties__summary {
  font-size: var(--font-size-sm);
}

.properties__why {
  font-size: var(--font-size-sm);
  font-weight: 600;
  animation: properties-appear 240ms var(--ease-out) backwards;
}

.properties__explain {
  justify-self: start;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-accent);
  font: inherit;
  font-size: var(--font-size-sm);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.properties__explain:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@keyframes properties-appear {
  from {
    opacity: 0;
  }
}
</style>
