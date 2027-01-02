<script setup lang="ts">
import { computed } from "vue";
import type { TraceStep } from "@/entities/graph";

const props = defineProps<{
  step: TraceStep;
  index: number;
  resultTitle: string;
  withNote: boolean;
}>();

const chips = computed(() => {
  const list: { key: string; text: string }[] = [];
  const seen: Record<string, number> = {};
  for (const text of props.step.structure) {
    const count = seen[text] === undefined ? 0 : seen[text];
    seen[text] = count + 1;
    list.push({ key: text + "#" + count, text: text });
  }
  return list;
});
</script>

<template>
  <div class="state">
    <Transition v-if="withNote" name="state-note" mode="out-in">
      <p :key="index" class="state__note" aria-live="polite">{{ step.note }}</p>
    </Transition>

    <div v-if="step.structureTitle !== '' && chips.length > 0" class="state__block">
      <span class="state__label">{{ step.structureTitle }}</span>
      <TransitionGroup tag="ul" name="state-chip" class="state__chips">
        <li v-for="(chip, position) in chips" :key="chip.key" class="state__chip">
          <span v-if="position === 0" class="state__chip-head" aria-hidden="true" />
          {{ chip.text }}
        </li>
      </TransitionGroup>
    </div>

    <div v-if="step.table.length > 0" class="state__block">
      <table class="state__table">
        <thead>
          <tr>
            <th v-for="head in step.tableHead" :key="head" scope="col">{{ head }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in step.table"
            :key="row.id + (row.changed ? '-' + index : '')"
            :class="{
              'state__row--changed': row.changed,
              'state__row--done': row.done,
              'state__row--current': row.id === step.current,
            }"
          >
            <td
              v-for="(cell, position) in row.cells"
              :key="position"
              :class="{ 'state__cell--focus': position === row.focus }"
            >
              {{ cell }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="step.result !== ''" class="state__result">
      <span class="state__label">{{ resultTitle }}</span>
      <span class="state__result-text">{{ step.result }}</span>
    </p>
  </div>
</template>

<style scoped>
.state__cell--focus {
  background: var(--graph-active);
  color: var(--color-on-accent);
  font-weight: 700;
}

.state {
  display: grid;
  gap: var(--space-3);
}

.state__note {
  min-height: 3em;
  margin: 0;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  line-height: 1.5;
}

.state__block {
  display: grid;
  gap: var(--space-1);
}

.state__label {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.state__chips {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-height: 34px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.state__chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 var(--space-3);
  border: 1px solid color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  border-radius: 999px;
  background: var(--color-accent-muted);
  color: var(--color-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.state__chip-head {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--color-accent);
}

.state-chip-move,
.state-chip-enter-active,
.state-chip-leave-active {
  transition:
    opacity 320ms var(--ease-out),
    transform 320ms var(--ease-out);
}

.state-chip-enter-from {
  opacity: 0;
  transform: translateX(16px) scale(0.85);
}

.state-chip-leave-to {
  opacity: 0;
  transform: translateY(-12px) scale(0.85);
}

.state-chip-leave-active {
  position: absolute;
}

.state__table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.state__table th,
.state__table td {
  padding: 5px var(--space-2);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
}

.state__table th {
  color: var(--color-text-muted);
  font-weight: 400;
}

.state__row--done td {
  color: var(--color-text-muted);
}

.state__row--current td {
  background: var(--color-accent-muted);
  color: var(--color-text);
  font-weight: 600;
}

.state__row--changed td {
  animation: state-flash 900ms var(--ease-out);
}

.state__result {
  display: grid;
  gap: var(--space-1);
  margin: 0;
}

.state__result-text {
  font-weight: 600;
  line-height: 1.5;
}

.state-note-enter-active,
.state-note-leave-active {
  transition:
    opacity 180ms var(--ease-out),
    transform 180ms var(--ease-out);
}

.state-note-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.state-note-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@keyframes state-flash {
  from {
    background: color-mix(in srgb, var(--color-success) 30%, transparent);
  }
}
</style>
