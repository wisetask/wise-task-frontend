<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import {
  pathsOfLength,
  pathWeight,
  power,
  type Matrix,
  type RelationKind,
} from "@/entities/relation";
import { GuidedTour, RELATIONS_TOUR, requestTour } from "@/features/guided-tour";
import { motionAllowed } from "@/shared/lib/motion";
import { UiButton, UiSegmented } from "@/shared/ui";
import { GraphCanvas, makeSelection } from "@/widgets/graph-editor";
import {
  countFilled,
  countMistakes,
  emptyAnswers,
  isSolved,
  RelationMatrix,
  type Answers,
  type CellMark,
  type CellPosition,
} from "@/widgets/relation-matrix";
import {
  freshMarks,
  pairHint,
  violationMarks,
  violationVertices,
  type Violation,
} from "../lib/relationExplain";
import {
  cutPaths,
  edgeId,
  pairSelection,
  pathSelection,
  relationToGraph,
  vertexId,
} from "../lib/relationGraph";
import {
  DEFAULT_KIND,
  DEFAULT_PAIRS,
  DEFAULT_SIZE,
  defaultRelation,
  generateWithRetries,
  type GeneratedRelation,
} from "../lib/relationSetup";
import {
  canSolve,
  cellRecipe,
  cellSize,
  multiplyRule,
  operandTitle,
  powerSteps,
} from "../lib/relationStudy";
import {
  checkText,
  describePaths,
  MAX_POWER,
  MIN_POWER,
  MULTIPLY_OPTIONS,
  powerTitle,
  progressText,
  toMultiplyKind,
} from "../lib/relationText";
import CellBreakdown from "./CellBreakdown.vue";
import RelationProperties from "./RelationProperties.vue";
import RelationsSetup from "./RelationsSetup.vue";

interface CheckResult {
  solved: boolean;
  mistakes: number;
  empty: number;
}

const relation = ref<Matrix>(defaultRelation());
const kind = ref<RelationKind>(DEFAULT_KIND);
const lastRequest = ref({ size: DEFAULT_SIZE, pairs: DEFAULT_PAIRS, kind: DEFAULT_KIND });
const graphKey = ref(0);

const multiplyValue = ref("classic");
const pendingMultiply = ref("");
const exponent = ref(MIN_POWER);
const answers = ref<Answers>(emptyAnswers(DEFAULT_SIZE));
const drafts = ref<Record<number, Answers>>({});
const solvedPowers = ref<number[]>([]);
const checkResult = ref<CheckResult | null>(null);
const revealed = ref(false);
const hovered = ref<CellPosition | null>(null);
const baseHovered = ref<CellPosition | null>(null);
const violation = ref<Violation | null>(null);
const pathStep = ref(0);
let pathTimer: number | null = null;

const multiplyKind = computed(() => toMultiplyKind(multiplyValue.value));
const size = computed(() => relation.value.length);
const graph = computed(() => relationToGraph(relation.value, kind.value));
const expected = computed(() => power(relation.value, exponent.value, multiplyKind.value));
const operand = computed(() => {
  if (exponent.value <= MIN_POWER) {
    return relation.value;
  }
  return power(relation.value, exponent.value - 1, multiplyKind.value);
});
const steps = computed(() => powerSteps(exponent.value, solvedPowers.value));
const rule = computed(() => multiplyRule(multiplyKind.value, exponent.value));
const solvedNow = computed(() => solvedPowers.value.includes(exponent.value));
const filledCount = computed(() => countFilled(answers.value));
const totalCells = computed(() => size.value * size.value);
const filledShare = computed(() => Math.round((filledCount.value / totalCells.value) * 100));
const matrixStyle = computed(() => ({ "--matrix-cell": cellSize(size.value) }));
const isLastPower = computed(() => exponent.value >= MAX_POWER);

const activeCell = computed(() => {
  const cell = hovered.value;
  if (cell === null || cell.row >= size.value || cell.col >= size.value) {
    return null;
  }
  return cell;
});

const hoveredPaths = computed<number[][]>(() => {
  const cell = activeCell.value;
  if (cell === null || !solvedNow.value) {
    return [];
  }
  return pathsOfLength(relation.value, cell.row, cell.col, exponent.value);
});

const baseCell = computed(() => {
  const cell = baseHovered.value;
  if (cell === null || cell.row >= size.value || cell.col >= size.value) {
    return null;
  }
  return cell;
});

const violationSelection = computed(() => {
  const vertexIds: string[] = [];
  for (const index of violationVertices(violation.value)) {
    vertexIds.push(vertexId(index));
  }
  const edgeIds: string[] = [];
  if (violation.value !== null) {
    for (const cell of violation.value.present) {
      edgeIds.push(edgeId(cell.row, cell.col, kind.value));
    }
  }
  return makeSelection(vertexIds, edgeIds);
});

const highlight = computed(() => {
  const cell = activeCell.value;
  if (cell !== null) {
    if (solvedNow.value) {
      const shown = cutPaths(hoveredPaths.value, pathStep.value);
      const parts = pathSelection(shown, kind.value);
      return makeSelection(parts.vertexIds, parts.edgeIds);
    }
    return makeSelection([vertexId(cell.row), vertexId(cell.col)], []);
  }
  const pair = baseCell.value;
  if (pair !== null) {
    const parts = pairSelection(relation.value, pair.row, pair.col, kind.value);
    return makeSelection(parts.vertexIds, parts.edgeIds);
  }
  return violationSelection.value;
});

const baseMarks = computed<CellMark[]>(() => {
  const marks = violationMarks(violation.value);
  const pair = baseCell.value;
  if (pair !== null && pair.row !== pair.col) {
    marks.push({ row: pair.col, col: pair.row, kind: "mirror" });
  }
  return marks;
});

const answerMarks = computed<CellMark[]>(() => {
  if (!solvedNow.value) {
    return [];
  }
  return freshMarks(operand.value, expected.value);
});

const breakdownCell = computed(() => (solvedNow.value ? activeCell.value : null));

const recipe = computed(() => {
  const cell = activeCell.value;
  const pair = baseCell.value;
  if (cell === null && pair !== null) {
    return pairHint(relation.value, pair.row, pair.col);
  }
  if (cell === null) {
    return (
      "Встаньте в клетку " +
      powerTitle(exponent.value) +
      ": подсветятся строка и столбец, которые нужно перемножить, а на графе — начало и конец пути."
    );
  }
  if (!solvedNow.value) {
    return cellRecipe(cell.row, cell.col, exponent.value);
  }
  let weights: number[] | null = null;
  if (multiplyKind.value === "tropical") {
    weights = [];
    for (const path of hoveredPaths.value) {
      weights.push(pathWeight(relation.value, path));
    }
  }
  return describePaths(cell.row, cell.col, hoveredPaths.value, exponent.value, weights);
});

const verdict = computed(() => {
  if (checkResult.value === null) {
    return "";
  }
  return checkText(checkResult.value.mistakes, checkResult.value.empty);
});

const canReveal = computed(
  () => checkResult.value !== null && !checkResult.value.solved && checkResult.value.mistakes > 0,
);

watch(answers, () => {
  checkResult.value = null;
  revealed.value = false;
});

function stopPathTimer() {
  if (pathTimer !== null) {
    window.clearInterval(pathTimer);
    pathTimer = null;
  }
}

function startPathReveal() {
  stopPathTimer();
  if (!motionAllowed()) {
    pathStep.value = exponent.value;
    return;
  }
  pathStep.value = 1;
  pathTimer = window.setInterval(() => {
    if (pathStep.value >= exponent.value) {
      stopPathTimer();
      return;
    }
    pathStep.value = pathStep.value + 1;
  }, 280);
}

watch(hoveredPaths, startPathReveal);

onBeforeUnmount(stopPathTimer);

function resetWork() {
  drafts.value = {};
  solvedPowers.value = [];
  exponent.value = MIN_POWER;
  answers.value = emptyAnswers(size.value);
  hovered.value = null;
  baseHovered.value = null;
  pendingMultiply.value = "";
}

function applyRelation(matrix: Matrix, newKind: RelationKind) {
  relation.value = matrix;
  kind.value = newKind;
  graphKey.value = graphKey.value + 1;
  violation.value = null;
  resetWork();
}

function onCustom(matrix: Matrix) {
  applyRelation(matrix, "any");
}

function onGenerate(result: GeneratedRelation) {
  lastRequest.value = { size: result.size, pairs: result.pairs, kind: result.kind };
  applyRelation(result.matrix, result.kind);
}

function goToStep(next: number) {
  if (next === exponent.value || !canSolve(next, solvedPowers.value)) {
    return;
  }
  const saved: Record<number, Answers> = {};
  for (const key of Object.keys(drafts.value)) {
    saved[Number(key)] = drafts.value[Number(key)];
  }
  saved[exponent.value] = answers.value;
  drafts.value = saved;
  exponent.value = next;
  const draft = saved[next];
  answers.value = draft === undefined ? emptyAnswers(size.value) : draft;
  hovered.value = null;
}

function onCheck() {
  const result = {
    solved: isSolved(answers.value, expected.value),
    mistakes: countMistakes(answers.value, expected.value),
    empty: totalCells.value - filledCount.value,
  };
  checkResult.value = result;
  if (result.solved && !solvedPowers.value.includes(exponent.value)) {
    solvedPowers.value = solvedPowers.value.concat([exponent.value]);
  }
}

function onReveal() {
  revealed.value = true;
}

function onClear() {
  answers.value = emptyAnswers(size.value);
}

function onNext() {
  if (!isLastPower.value) {
    goToStep(exponent.value + 1);
    return;
  }
  const request = lastRequest.value;
  const matrix = generateWithRetries(request.size, request.pairs, request.kind);
  if (matrix !== null) {
    applyRelation(matrix, request.kind);
  }
}

function hasWork(): boolean {
  if (solvedPowers.value.length > 0 || filledCount.value > 0) {
    return true;
  }
  for (const key of Object.keys(drafts.value)) {
    if (countFilled(drafts.value[Number(key)]) > 0) {
      return true;
    }
  }
  return false;
}

function requestMultiply(value: string) {
  if (value === multiplyValue.value) {
    return;
  }
  if (!hasWork()) {
    multiplyValue.value = value;
    resetWork();
    return;
  }
  pendingMultiply.value = value;
}

function confirmMultiply() {
  multiplyValue.value = pendingMultiply.value;
  resetWork();
}
</script>

<template>
  <main class="relations">
    <header class="relations__head">
      <h1 class="relations__title">Отношения</h1>
      <p class="relations__lead">
        Возводите матрицу отношения в степень и разбирайтесь, что считает каждая клетка: пути по
        графу, их наличие или вес.
      </p>
      <button type="button" class="relations__tour" @click="requestTour">
        Как пользоваться страницей
      </button>
    </header>

    <RelationsSetup @generate="onGenerate" @custom="onCustom" />

    <div class="relations__work">
      <div class="relations__left">
        <section class="relations__card" aria-labelledby="relations-graph-title">
          <div class="relations__card-head">
            <h2 id="relations-graph-title" class="relations__card-title">Граф отношения</h2>
            <span class="relations__legend">стрелка a → b — это пара (a, b)</span>
          </div>
          <div class="relations__graph">
            <GraphCanvas :key="graphKey" :graph="graph" readonly :selection="highlight" />
          </div>
        </section>
        <RelationProperties :matrix="relation" @explain="violation = $event" />
      </div>

      <section class="relations__card relations__board" aria-labelledby="relations-board-title">
        <div class="relations__card-head">
          <h2 id="relations-board-title" class="relations__card-title">Степени матрицы</h2>
          <UiSegmented
            :model-value="multiplyValue"
            :options="MULTIPLY_OPTIONS"
            label="Вид умножения"
            @update:model-value="requestMultiply"
          />
        </div>

        <div v-if="pendingMultiply !== ''" class="relations__confirm" role="alert">
          <span>Ответы и пройденные степени сотрутся. Сменить умножение?</span>
          <UiButton variant="primary" size="sm" @click="confirmMultiply">Сменить</UiButton>
          <UiButton size="sm" @click="pendingMultiply = ''">Отмена</UiButton>
        </div>

        <ol class="relations__steps" aria-label="Степени">
          <li v-for="step in steps" :key="step.exponent">
            <button
              type="button"
              class="relations__step"
              :class="'relations__step--' + step.state"
              :disabled="step.state === 'locked'"
              :aria-current="step.exponent === exponent ? 'step' : undefined"
              :title="step.state === 'locked' ? 'Сначала найдите предыдущую степень' : ''"
              @click="goToStep(step.exponent)"
            >
              <svg v-if="step.state === 'done'" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
              </svg>
              <svg v-else-if="step.state === 'locked'" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="4" y="7" width="8" height="6" rx="1" />
                <path d="M5.8 7 V5.3 A2.2 2.2 0 0 1 10.2 5.3 V7" />
              </svg>
              {{ step.title }}
            </button>
          </li>
        </ol>

        <div class="relations__rule">
          <p class="relations__rule-meaning">
            <strong>{{ powerTitle(exponent) }}(i, j)</strong> — {{ rule.meaning }}
          </p>
          <p class="relations__rule-formula">{{ rule.formula }}</p>
        </div>

        <div class="relations__equation" :style="matrixStyle">
          <div :key="'operand-' + exponent" class="relations__operand">
            <RelationMatrix
              :title="operandTitle(exponent)"
              :values="operand"
              :focus-row="activeCell === null ? null : activeCell.row"
            />
          </div>
          <span class="relations__operator" aria-hidden="true">×</span>
          <RelationMatrix
            title="A"
            :values="relation"
            diagonal
            :marks="baseMarks"
            :highlight="baseCell"
            :focus-col="activeCell === null ? null : activeCell.col"
            @hover="baseHovered = $event"
          />
          <span class="relations__operator" aria-hidden="true">=</span>
          <RelationMatrix
            v-model:answers="answers"
            :title="powerTitle(exponent)"
            editable
            :expected="expected"
            :show-result="revealed || solvedNow"
            :wave="solvedNow"
            :marks="answerMarks"
            :highlight="activeCell"
            @hover="hovered = $event"
          />
        </div>

        <p class="relations__recipe" aria-live="polite">{{ recipe }}</p>

        <CellBreakdown
          v-if="breakdownCell !== null"
          :operand="operand"
          :base="relation"
          :row="breakdownCell.row"
          :col="breakdownCell.col"
          :kind="multiplyKind"
          :left-title="operandTitle(exponent)"
          :result="expected[breakdownCell.row][breakdownCell.col]"
        />

        <p v-if="answerMarks.length > 0" class="relations__fresh">
          <span class="relations__fresh-swatch" aria-hidden="true" />
          Выделены клетки, где путь длины {{ exponent }} есть, а в {{ operandTitle(exponent) }} там
          был 0.
        </p>

        <div class="relations__progress">
          <div class="relations__bar" aria-hidden="true">
            <span class="relations__bar-fill" :style="{ width: filledShare + '%' }" />
          </div>
          <span class="relations__progress-text">{{ progressText(filledCount, totalCells) }}</span>
        </div>

        <div v-if="solvedNow" class="relations__success" role="status">
          <svg class="relations__success-mark" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5 L10 17.5 L19 7" />
          </svg>
          <div class="relations__success-text">
            <strong>{{ powerTitle(exponent) }} найдена верно.</strong>
            <span>Наведите на клетку, чтобы увидеть пути, которые она считает.</span>
          </div>
          <UiButton variant="primary" @click="onNext">
            {{ isLastPower ? "Новое отношение" : "Дальше: " + powerTitle(exponent + 1) }}
          </UiButton>
        </div>
        <div v-else class="relations__actions">
          <UiButton variant="primary" :disabled="filledCount === 0" @click="onCheck">
            Проверить
          </UiButton>
          <UiButton v-if="canReveal && !revealed" @click="onReveal"
            >Показать неверные клетки</UiButton
          >
          <UiButton :disabled="filledCount === 0" @click="onClear">Очистить</UiButton>
          <span
            v-if="verdict !== ''"
            class="relations__verdict"
            :class="{
              'relations__verdict--wrong': checkResult !== null && checkResult.mistakes > 0,
            }"
            role="status"
          >
            {{ verdict }}
          </span>
        </div>
      </section>
    </div>
    <GuidedTour id="relations" :steps="RELATIONS_TOUR" />
  </main>
</template>

<style scoped>
.relations {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 88rem;
  margin: 0 auto;
  padding: var(--space-5) var(--space-4) var(--space-6);
}

.relations__head {
  display: grid;
  gap: var(--space-1);
}

.relations__tour {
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

.relations__tour:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.relations__title {
  margin: 0;
  font-size: var(--font-size-xl);
}

.relations__lead {
  max-width: 62ch;
  margin: 0;
  color: var(--color-text-muted);
}

.relations__work {
  display: grid;
  grid-template-columns: minmax(300px, 400px) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.relations__left {
  display: grid;
  gap: var(--space-4);
}

.relations__card {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.relations__card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
}

.relations__card-title {
  margin: 0;
  font-size: var(--font-size-md);
}

.relations__legend {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.relations__graph {
  height: 22rem;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--graph-canvas-bg);
}

.relations__confirm {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  font-size: var(--font-size-sm);
}

.relations__steps {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.relations__step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.relations__step:hover:not(:disabled) {
  transform: translateY(-1px);
}

.relations__step:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.relations__step--current {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.relations__step--done {
  border-color: var(--graph-green-stroke);
  background: var(--graph-green-fill);
}

.relations__step--done[aria-current="step"] {
  box-shadow: 0 0 0 2px var(--color-accent);
}

.relations__step--locked {
  color: var(--color-text-muted);
  cursor: not-allowed;
  opacity: 0.6;
}

.relations__step svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.relations__rule {
  display: grid;
  gap: 2px;
  padding: var(--space-3);
  border-left: 3px solid var(--color-accent);
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
  background: var(--color-surface-muted);
}

.relations__rule-meaning,
.relations__rule-formula {
  margin: 0;
}

.relations__rule-formula {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.relations__equation {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) 0;
  overflow-x: auto;
}

.relations__operator {
  flex: none;
  padding-top: var(--space-5);
  color: var(--color-text-muted);
  font-size: 22px;
  font-weight: 300;
}

.relations__operand {
  display: flex;
  animation: relations-slide 380ms var(--ease-out) backwards;
}

.relations__fresh {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.relations__fresh-swatch {
  flex: none;
  width: 14px;
  height: 14px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--color-accent) 22%, var(--color-surface));
  box-shadow: inset 0 0 0 1px var(--color-border);
}

.relations__recipe {
  min-height: 2.8em;
  margin: 0;
  color: var(--color-text-muted);
}

.relations__progress {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.relations__bar {
  flex: 1;
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--color-surface-hover);
}

.relations__bar-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--color-accent);
  transition: width var(--duration) var(--ease-out);
}

.relations__progress-text {
  flex: none;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.relations__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.relations__verdict {
  font-weight: 600;
}

.relations__verdict--wrong {
  color: var(--color-danger);
}

.relations__success {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--graph-green-stroke);
  border-radius: var(--radius-md);
  background: var(--graph-green-fill);
  animation: relations-rise 360ms var(--ease-out) backwards;
}

.relations__success-mark {
  flex: none;
  width: 28px;
  height: 28px;
  fill: none;
  stroke: var(--color-success);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.relations__success-text {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 200px;
}

.relations__success-text span {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

@keyframes relations-slide {
  from {
    opacity: 0;
    transform: translateX(48px);
  }
}

@keyframes relations-rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

@media (max-width: 68rem) {
  .relations__work {
    grid-template-columns: minmax(0, 1fr);
  }

  .relations__graph {
    height: 18rem;
  }
}

@media (max-width: 40rem) {
  .relations {
    padding: var(--space-4) var(--space-3) var(--space-5);
  }

  .relations__equation {
    flex-wrap: wrap;
    justify-content: center;
  }

  .relations__operator {
    padding-top: 0;
  }
}
</style>
