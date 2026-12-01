<script setup lang="ts">
import { computed } from "vue";
import type { Matrix, MultiplyKind } from "@/entities/relation";
import { cellTerms, combineText } from "../lib/relationExplain";

const props = defineProps<{
  operand: Matrix;
  base: Matrix;
  row: number;
  col: number;
  kind: MultiplyKind;
  leftTitle: string;
  result: number;
}>();

const terms = computed(() =>
  cellTerms(props.operand, props.base, props.row, props.col, props.kind),
);
</script>

<template>
  <div class="breakdown" aria-live="polite">
    <p class="breakdown__head">
      Строка {{ row + 1 }} из {{ leftTitle }} × столбец {{ col + 1 }} из A — по всем k:
    </p>
    <ol :key="row + '-' + col" class="breakdown__terms">
      <li
        v-for="term in terms"
        :key="term.k"
        class="breakdown__term"
        :class="{ 'breakdown__term--active': term.active }"
        :style="{ '--term-order': term.k }"
      >
        <span class="breakdown__value">{{ term.text }}</span>
        <span class="breakdown__k">k = {{ term.k + 1 }}</span>
      </li>
      <li class="breakdown__result" :style="{ '--term-order': terms.length }">
        <span class="breakdown__value">= {{ result }}</span>
        <span class="breakdown__k">{{ combineText(kind) }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.breakdown {
  display: grid;
  gap: var(--space-2);
}

.breakdown__head {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.breakdown__terms {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.breakdown__term,
.breakdown__result {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-width: 56px;
  padding: 6px var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
  animation: breakdown-in 260ms var(--ease-out) backwards;
  animation-delay: calc(var(--term-order) * 70ms);
}

.breakdown__term--active {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-text);
  font-weight: 700;
}

.breakdown__result {
  border-color: var(--graph-green-stroke);
  background: var(--graph-green-fill);
  color: var(--color-text);
  font-weight: 700;
}

.breakdown__k {
  font-size: 11px;
  font-weight: 400;
  color: var(--color-text-muted);
}

@keyframes breakdown-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
}
</style>
