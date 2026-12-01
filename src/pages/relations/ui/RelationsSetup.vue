<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  maxPairs,
  MAX_SIZE,
  minPairs,
  MIN_SIZE,
  type Matrix,
  type RelationKind,
} from "@/entities/relation";
import { UiButton, UiSegmented, UiTextField } from "@/shared/ui";
import { parsePairs } from "../lib/relationExplain";
import {
  clampPairs,
  DEFAULT_KIND,
  DEFAULT_PAIRS,
  DEFAULT_SIZE,
  generateWithRetries,
  kindDescription,
  KIND_OPTIONS,
  toRelationKind,
  type GeneratedRelation,
} from "../lib/relationSetup";

const emit = defineEmits<{
  generate: [result: GeneratedRelation];
  custom: [matrix: Matrix];
}>();

const kindValue = ref<string>(DEFAULT_KIND);
const size = ref(DEFAULT_SIZE);
const pairs = ref(DEFAULT_PAIRS);
const errorText = ref("");
const ownOpen = ref(false);
const ownText = ref("");
const ownError = ref("");

const kind = computed<RelationKind>(() => toRelationKind(kindValue.value));
const lowestPairs = computed(() => minPairs(size.value));
const highestPairs = computed(() => maxPairs(size.value, kind.value));

watch(ownText, () => {
  ownError.value = "";
});

function onOwn() {
  const parsed = parsePairs(ownText.value);
  if (parsed.matrix === null) {
    ownError.value = parsed.error;
    return;
  }
  emit("custom", parsed.matrix);
}

watch([kind, size], () => {
  pairs.value = clampPairs(pairs.value, size.value, kind.value);
  errorText.value = "";
});

function changeSize(step: number) {
  const next = size.value + step;
  if (next >= MIN_SIZE && next <= MAX_SIZE) {
    size.value = next;
  }
}

function changePairs(step: number) {
  pairs.value = clampPairs(pairs.value + step, size.value, kind.value);
}

function onGenerate() {
  const matrix = generateWithRetries(size.value, pairs.value, kind.value);
  if (matrix === null) {
    errorText.value = "Не получилось собрать связное отношение. Попробуйте добавить пар.";
    return;
  }
  errorText.value = "";
  emit("generate", {
    matrix: matrix,
    kind: kind.value,
    size: size.value,
    pairs: pairs.value,
  });
}
</script>

<template>
  <section class="setup" aria-label="Новое отношение">
    <div class="setup__row">
      <UiSegmented
        v-model="kindValue"
        class="setup__kinds"
        :options="KIND_OPTIONS"
        label="Тип отношения"
      />
      <div class="setup__stepper" role="group" aria-label="Число элементов">
        <span class="setup__stepper-label">Элементов</span>
        <button
          type="button"
          class="setup__step"
          :disabled="size <= MIN_SIZE"
          aria-label="Меньше элементов"
          @click="changeSize(-1)"
        >
          −
        </button>
        <output class="setup__value">{{ size }}</output>
        <button
          type="button"
          class="setup__step"
          :disabled="size >= MAX_SIZE"
          aria-label="Больше элементов"
          @click="changeSize(1)"
        >
          +
        </button>
      </div>
      <div class="setup__stepper" role="group" aria-label="Число пар">
        <span class="setup__stepper-label">Пар</span>
        <button
          type="button"
          class="setup__step"
          :disabled="pairs <= lowestPairs"
          aria-label="Меньше пар"
          @click="changePairs(-1)"
        >
          −
        </button>
        <output class="setup__value">{{ pairs }}</output>
        <button
          type="button"
          class="setup__step"
          :disabled="pairs >= highestPairs"
          aria-label="Больше пар"
          @click="changePairs(1)"
        >
          +
        </button>
      </div>
      <UiButton variant="primary" class="setup__generate" @click="onGenerate">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 12 A8 8 0 1 1 17.7 6.3" />
          <path d="M20 4 V8.5 H15.5" />
        </svg>
        Новое отношение
      </UiButton>
    </div>
    <div class="setup__footer">
      <p class="setup__description">{{ kindDescription(kind) }}</p>
      <button
        type="button"
        class="setup__own-toggle"
        :aria-expanded="ownOpen"
        aria-controls="relations-own"
        @click="ownOpen = !ownOpen"
      >
        {{ ownOpen ? "Скрыть свои пары" : "Ввести свои пары" }}
      </button>
    </div>
    <p v-if="errorText !== ''" class="setup__error" role="alert">{{ errorText }}</p>
    <form v-if="ownOpen" id="relations-own" class="setup__own" @submit.prevent="onOwn">
      <UiTextField
        v-model="ownText"
        class="setup__own-field"
        label="Пары отношения"
        placeholder="1 2, 2 3, 3 1"
        hint="Элементы от 1 до 9, пары через запятую. Например, задача из методички."
        :error="ownError"
      />
      <UiButton type="submit">Построить</UiButton>
    </form>
  </section>
</template>

<style scoped>
.setup {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.setup__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-4);
}

.setup__kinds {
  flex: 1 1 420px;
}

.setup__stepper {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.setup__stepper-label {
  margin-right: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.setup__step {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.setup__step:hover:not(:disabled) {
  background: var(--color-surface-hover);
}

.setup__step:active:not(:disabled) {
  transform: scale(0.92);
}

.setup__step:disabled {
  opacity: 0.4;
  cursor: default;
}

.setup__step:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.setup__value {
  min-width: 2ch;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.setup__generate {
  margin-left: auto;
}

.setup__generate svg {
  width: 16px;
  height: 16px;
  margin-right: 6px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  vertical-align: -3px;
}

.setup__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-1) var(--space-3);
}

.setup__own-toggle {
  padding: 0;
  border: none;
  background: none;
  color: var(--color-accent);
  font: inherit;
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.setup__own-toggle:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.setup__own {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-3);
  padding-top: var(--space-2);
  border-top: 1px solid var(--color-border);
  animation: setup-open 220ms var(--ease-out) backwards;
}

.setup__own-field {
  flex: 1 1 320px;
}

.setup__own > :last-child {
  margin-top: 26px;
}

@keyframes setup-open {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
}

.setup__description {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.setup__error {
  margin: 0;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}
</style>
