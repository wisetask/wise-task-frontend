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
import { usePageLayout } from "@/shared/lib/usePageLayout";
import { UiButton, UiCard, UiSegmented } from "@/shared/ui";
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
const root = ref<HTMLElement | null>(null);
const { isPhone } = usePageLayout(root);
const matrixStyle = computed(() => ({
  "--full-cell": cellSize(size.value),
  "--matrix-columns": size.value + 1,
}));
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
      "Выберите клетку (i, j) матрицы " +
      powerTitle(exponent.value) +
      ", чтобы увидеть, какие строка и столбец участвуют в её вычислении."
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
  <main ref="root" class="relations" :class="{ 'relations--phone': isPhone }">
    <header class="relations__head">
      <h1 class="relations__title">Бинарные отношения</h1>
      <p class="relations__lead">Исследуйте свойства бинарных отношений.</p>
      <UiButton class="relations__tour" size="sm" @click="requestTour">
        Как пользоваться страницей
      </UiButton>
    </header>

    <RelationsSetup :is-phone="isPhone" @generate="onGenerate" @custom="onCustom" />

    <div class="relations__work">
      <div class="relations__left">
        <UiCard class="relations__card" title="Граф отношения">
          <template #actions>
            <span class="relations__legend">стрелка a → b — это пара (a, b)</span>
          </template>
          <div class="relations__graph">
            <GraphCanvas :key="graphKey" :graph="graph" readonly :selection="highlight" />
          </div>
        </UiCard>
        <RelationProperties :matrix="relation" @explain="violation = $event" />
      </div>

      <UiCard class="relations__card relations__board" title="Возведение матрицы в степень">
        <template #actions>
          <UiSegmented
            :model-value="multiplyValue"
            :options="MULTIPLY_OPTIONS"
            label="Вид умножения"
            @update:model-value="requestMultiply"
          />
        </template>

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
          <div :key="'operand-' + exponent" class="relations__operand relations__factor">
            <RelationMatrix
              :title="operandTitle(exponent)"
              :values="operand"
              :focus-row="activeCell === null ? null : activeCell.row"
            />
          </div>
          <span class="relations__operator" aria-hidden="true">×</span>
          <RelationMatrix
            class="relations__factor"
            title="A"
            :values="relation"
            diagonal
            :marks="baseMarks"
            :highlight="baseCell"
            :focus-col="activeCell === null ? null : activeCell.col"
            @hover="baseHovered = $event"
          />
          <span class="relations__operator relations__operator--equals" aria-hidden="true">=</span>
          <RelationMatrix
            v-model:answers="answers"
            class="relations__product"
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
      </UiCard>
    </div>
    <GuidedTour id="relations" :steps="RELATIONS_TOUR" />
  </main>
</template>

<style scoped src="./RelationsPage.css"></style>
