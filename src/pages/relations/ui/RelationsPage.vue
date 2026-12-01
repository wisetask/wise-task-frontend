<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  pathsOfLength,
  pathWeight,
  power,
  type Matrix,
  type RelationKind,
} from "@/entities/relation";
import { UiButton, UiSegmented } from "@/shared/ui";
import { GraphCanvas, makeSelection } from "@/widgets/graph-editor";
import {
  countFilled,
  countMistakes,
  emptyAnswers,
  isSolved,
  RelationMatrix,
  type Answers,
  type CellPosition,
} from "@/widgets/relation-matrix";
import { pathSelection, relationToGraph } from "../lib/relationGraph";
import {
  DEFAULT_KIND,
  DEFAULT_PAIRS,
  DEFAULT_SIZE,
  defaultRelation,
  generateWithRetries,
  type GeneratedRelation,
} from "../lib/relationSetup";
import {
  checkText,
  describePaths,
  hoverHint,
  MAX_POWER,
  MIN_POWER,
  MULTIPLY_OPTIONS,
  powerOptions,
  powerTitle,
  progressText,
  toExponent,
  toMultiplyKind,
} from "../lib/relationText";
import RelationsSetup from "./RelationsSetup.vue";

interface CheckResult {
  solved: boolean;
  mistakes: number;
  empty: number;
}

interface PendingChange {
  field: "multiply" | "power";
  value: string;
}

const POWER_OPTIONS = powerOptions();

const relation = ref<Matrix>(defaultRelation());
const kind = ref<RelationKind>(DEFAULT_KIND);
const lastRequest = ref({ size: DEFAULT_SIZE, pairs: DEFAULT_PAIRS, kind: DEFAULT_KIND });

const multiplyValue = ref("classic");
const exponentValue = ref(String(MIN_POWER));
const answers = ref<Answers>(emptyAnswers(DEFAULT_SIZE));
const hovered = ref<CellPosition | null>(null);
const graphKey = ref(0);
const checkResult = ref<CheckResult | null>(null);
const pendingChange = ref<PendingChange | null>(null);

const multiplyKind = computed(() => toMultiplyKind(multiplyValue.value));
const exponent = computed(() => toExponent(exponentValue.value));
const size = computed(() => relation.value.length);

const graph = computed(() => relationToGraph(relation.value, kind.value));
const expected = computed(() => power(relation.value, exponent.value, multiplyKind.value));
const matrixTitle = computed(() => powerTitle(exponent.value));

const filledCount = computed(() => countFilled(answers.value));
const explaining = computed(() => checkResult.value !== null && checkResult.value.solved);
const activeCell = computed(() => (explaining.value ? hovered.value : null));

const hoveredPaths = computed<number[][]>(() => {
  const cell = activeCell.value;
  if (cell === null || cell.row >= size.value || cell.col >= size.value) {
    return [];
  }
  return pathsOfLength(relation.value, cell.row, cell.col, exponent.value);
});

const highlight = computed(() => {
  const parts = pathSelection(hoveredPaths.value, kind.value);
  return makeSelection(parts.vertexIds, parts.edgeIds);
});

const pathsLine = computed(() => {
  if (!explaining.value) {
    return "";
  }
  const cell = activeCell.value;
  if (cell === null) {
    return hoverHint(exponent.value);
  }
  let weights: number[] | null = null;
  if (multiplyKind.value === "tropical") {
    weights = hoveredPaths.value.map((path) => pathWeight(relation.value, path));
  }
  return describePaths(cell.row, cell.col, hoveredPaths.value, exponent.value, weights);
});

const progressLine = computed(() => progressText(filledCount.value, size.value * size.value));

const verdictLine = computed(() => {
  if (checkResult.value === null) {
    return "";
  }
  return checkText(checkResult.value.mistakes, checkResult.value.empty);
});

const isLastPower = computed(() => exponent.value >= MAX_POWER);

watch([relation, multiplyKind, exponent], () => {
  answers.value = emptyAnswers(size.value);
  hovered.value = null;
});

watch(answers, () => {
  checkResult.value = null;
});

function onCheck() {
  checkResult.value = {
    solved: isSolved(answers.value, expected.value),
    mistakes: countMistakes(answers.value, expected.value),
    empty: size.value * size.value - filledCount.value,
  };
}

function applyChange(change: PendingChange) {
  if (change.field === "multiply") {
    multiplyValue.value = change.value;
  } else {
    exponentValue.value = change.value;
  }
  pendingChange.value = null;
}

function requestChange(field: PendingChange["field"], value: string) {
  const current = field === "multiply" ? multiplyValue.value : exponentValue.value;
  if (value === current) {
    return;
  }
  if (filledCount.value === 0) {
    applyChange({ field: field, value: value });
    return;
  }
  pendingChange.value = { field: field, value: value };
}

function confirmChange() {
  if (pendingChange.value !== null) {
    applyChange(pendingChange.value);
  }
}

function cancelChange() {
  pendingChange.value = null;
}

function applyRelation(matrix: Matrix, newKind: RelationKind) {
  relation.value = matrix;
  kind.value = newKind;
  graphKey.value = graphKey.value + 1;
  pendingChange.value = null;
}

function onGenerate(result: GeneratedRelation) {
  lastRequest.value = { size: result.size, pairs: result.pairs, kind: result.kind };
  applyRelation(result.matrix, result.kind);
}

function onNext() {
  if (!isLastPower.value) {
    exponentValue.value = String(exponent.value + 1);
    return;
  }
  const request = lastRequest.value;
  const matrix = generateWithRetries(request.size, request.pairs, request.kind);
  if (matrix === null) {
    return;
  }
  applyRelation(matrix, request.kind);
  exponentValue.value = String(MIN_POWER);
}
</script>

<template>
  <main class="relations">
    <h1 class="relations__title">Отношения</h1>
    <p class="relations__lead">
      Возведите отношение в степень, заполните матрицу и нажмите «Проверить». Когда матрица решена,
      наведите на клетку, чтобы увидеть на графе пути, которые она считает.
    </p>

    <RelationsSetup @generate="onGenerate" />

    <div class="relations__work">
      <div class="relations__graph">
        <GraphCanvas :key="graphKey" :graph="graph" readonly :selection="highlight" />
      </div>

      <div class="relations__side">
        <div class="relations__controls">
          <UiSegmented
            :model-value="multiplyValue"
            :options="MULTIPLY_OPTIONS"
            label="Вид умножения"
            @update:model-value="requestChange('multiply', $event)"
          />
          <UiSegmented
            :model-value="exponentValue"
            :options="POWER_OPTIONS"
            label="Степень"
            @update:model-value="requestChange('power', $event)"
          />
        </div>

        <div v-if="pendingChange !== null" class="relations__confirm" role="alert">
          <span>Введённые ответы сотрутся. Сменить?</span>
          <UiButton variant="primary" size="sm" @click="confirmChange">Сменить</UiButton>
          <UiButton size="sm" @click="cancelChange">Отмена</UiButton>
        </div>

        <div class="relations__matrices">
          <RelationMatrix title="A" :values="relation" />
          <RelationMatrix
            v-model:answers="answers"
            :title="matrixTitle"
            editable
            :expected="expected"
            :highlight="activeCell"
            @hover="hovered = $event"
          />
        </div>

        <p class="relations__note">{{ progressLine }}</p>

        <div class="relations__actions">
          <UiButton variant="primary" :disabled="filledCount === 0" @click="onCheck">
            Проверить
          </UiButton>
          <UiButton v-if="explaining" @click="onNext">
            {{ isLastPower ? "Сгенерировать новое отношение" : "Следующая степень" }}
          </UiButton>
        </div>

        <p
          v-if="verdictLine !== ''"
          class="relations__verdict"
          :class="{ 'relations__verdict--right': explaining }"
          role="status"
        >
          {{ verdictLine }}
        </p>
        <p v-if="pathsLine !== ''" class="relations__note">{{ pathsLine }}</p>
      </div>
    </div>
  </main>
</template>

<style scoped>
.relations {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 80rem;
  margin: 0 auto;
  padding: var(--space-5) var(--space-4);
}

.relations__title {
  margin: 0;
  font-size: var(--font-size-xl);
}

.relations__lead {
  margin: 0;
  color: var(--color-text-muted);
}

.relations__work {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.relations__graph {
  height: 32rem;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--graph-canvas-bg);
}

.relations__side {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.relations__controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.relations__confirm {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
}

.relations__matrices {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-5);
  overflow-x: auto;
}

.relations__note {
  margin: 0;
  color: var(--color-text-muted);
}

.relations__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.relations__verdict {
  margin: 0;
  color: var(--color-danger);
  font-weight: 600;
}

.relations__verdict--right {
  color: var(--color-success);
  font-size: var(--font-size-lg);
}

@media (max-width: 56rem) {
  .relations__work {
    grid-template-columns: minmax(0, 1fr);
  }

  .relations__graph {
    height: 24rem;
  }
}
</style>
