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
import { UiButton, UiCard, UiSegmented, UiSelect, UiTextField } from "@/shared/ui";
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

defineProps<{ isPhone: boolean }>();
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
  <UiCard class="setup" :class="{ 'setup--phone': isPhone }" aria-label="Новое отношение">
    <div class="setup__row">
      <UiSelect
        v-if="isPhone"
        v-model="kindValue"
        class="setup__kinds"
        :options="KIND_OPTIONS"
        label="Тип отношения"
      />
      <UiSegmented
        v-else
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
      <UiButton
        size="sm"
        :aria-expanded="ownOpen"
        aria-controls="relations-own"
        @click="ownOpen = !ownOpen"
      >
        {{ ownOpen ? "Скрыть свои пары" : "Ввести свои пары" }}
      </UiButton>
    </div>
    <p v-if="errorText !== ''" class="setup__error" role="alert">{{ errorText }}</p>
    <form v-if="ownOpen" id="relations-own" class="setup__own" @submit.prevent="onOwn">
      <UiTextField
        v-model="ownText"
        class="setup__own-field"
        label="Пары отношения"
        placeholder="1 2, 2 3, 3 1"
        hint="Элементы множества — числа от 1 до 9. Пары разделяйте запятой, например: 1 2, 2 3."
        :error="ownError"
      />
      <UiButton type="submit">Построить</UiButton>
    </form>
  </UiCard>
</template>

<style scoped src="./RelationsSetup.css"></style>
