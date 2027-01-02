<script setup lang="ts">
import { computed, ref } from "vue";
import { parseCombUserAnswer, type SetNode, type TaskAst } from "@/entities/combinatorics";
import {
  CombTaskAnswerPanel,
  CombTaskAttempts,
  verifyCombSubmission,
  type AttemptItem,
} from "@/pages/comb-tasks/";
import type { RunnerStats } from "../model/useCombConstructor";

const props = defineProps<{
  task: TaskAst;
  isRunning: boolean;
  runnerError?: string | null;
}>();

const emit = defineEmits<{
  runVerification: [callback: (stats: RunnerStats | null) => void];
}>();

const answerInput = ref("");
const attempts = ref<AttemptItem[]>([]);
let seq = 0;

function describeSet(node: SetNode): string {
  switch (node.type) {
    case "NumericSet":
      return `числа [${node.start}..${node.end}]`;
    case "DecartSet":
      return `декартово произведение (${node.dimensions.map(describeSet).join(" × ")})`;
    case "CombinationSet":
      return `сочетания по ${node.length} из множества: ${describeSet(node.element)}`;
    case "PermutationSet":
      return `перестановки${node.length ? ` по ${node.length}` : ""} из множества: ${describeSet(node.element)}`;
    case "SubSet":
      return `подмножества из множества: ${describeSet(node.element)}`;
    case "UnionSet":
      return `объединение ${node.sets.length} множеств`;
    case "EnumerationList":
      return `перечисление (${node.values.length} элементов)`;
    case "PermutationWithRepetitionSet":
      return `перестановки с повторениями из: ${describeSet(node.element)}`;
    case "DistinctSet":
      return `уникальные классы эквивалентности из: ${describeSet(node.element)}`;
  }
}

const sourceSetSummary = computed(() => describeSet(props.task.sourceSet));

function onTestFormula(rawFormula: string) {
  let userItems;
  try {
    userItems = parseCombUserAnswer(rawFormula);
  } catch {
    return;
  }

  emit("runVerification", (stats) => {
    if (!stats) return;
    const isCorrect = verifyCombSubmission(props.task, userItems, stats);
    const formattedVal =
      userItems.length === 0 ? "∅" : userItems.map((r) => r.toFraction().formatted).join("; ");

    const time = new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
    attempts.value = [
      {
        id: ++seq,
        time,
        formula: rawFormula,
        computedValue: formattedVal,
        isCorrect,
        totalSpace: stats.total,
        durationMs: stats.durationMs,
      },
      ...attempts.value,
    ];
  });
}
</script>

<template>
  <div class="comb-student-tab">
    <div class="comb-student-tab__banner">
      <strong>Предпросмотр глазами студента.</strong>
      <span
        >Введите тестовую формулу ниже, чтобы убедиться, что верификатор засчитывает верный
        ответ.</span
      >
    </div>

    <div class="comb-student-tab__workspace">
      <article class="statement-card">
        <div class="statement-card__meta">
          <span class="statement-card__draft">Черновик</span>
          <span v-if="task.metadata.category" class="statement-card__badge">
            {{ task.metadata.category }}
          </span>
          <span v-for="tag in task.metadata.tags ?? []" :key="tag" class="statement-card__tag">
            #{{ tag }}
          </span>
        </div>

        <h2 class="statement-card__title">
          {{ task.metadata.name.trim() || "Без названия" }}
        </h2>

        <div class="statement-card__desc">
          <p
            v-for="(line, idx) in (task.metadata.desc || 'Условие задачи пока не заполнено.').split(
              '\n',
            )"
            :key="idx"
          >
            {{ line }}
          </p>
        </div>

        <div class="statement-card__model">
          <span class="statement-card__model-label">Пространство элементарных исходов</span>
          <p class="statement-card__model-text">{{ sourceSetSummary }}</p>
        </div>
      </article>

      <div class="comb-student-tab__solve">
        <CombTaskAnswerPanel
          v-model="answerInput"
          :mode="task.verifierOptions?.mode"
          :loading="isRunning"
          @submit="onTestFormula"
        />
        <CombTaskAttempts
          :attempts="attempts"
          :is-computing="isRunning"
          @reuse="answerInput = $event"
          @clear="attempts = []"
        />
        <div v-if="runnerError" class="comb-student-tab__error" role="alert">
          {{ runnerError }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.comb-student-tab {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.comb-student-tab__banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-accent-muted);
  font-size: var(--font-size-sm);
  user-select: none;
}

.comb-student-tab__workspace {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
  max-width: 860px;
  margin: 0 auto;
  padding: 0 var(--space-4) var(--space-5);
}

.statement-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.statement-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.statement-card__draft {
  padding: 2px 8px;
  border: 1px dashed var(--color-accent);
  border-radius: 999px;
  color: var(--color-accent);
  font-size: 11px;
  font-weight: 700;
}

.statement-card__badge {
  padding: 3px var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 12px;
  font-weight: 700;
}

.statement-card__tag {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.statement-card__title {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
}

.statement-card__desc {
  font-size: var(--font-size-md);
  line-height: 1.65;
}

.statement-card__desc p {
  margin: 0 0 var(--space-2);
}

.statement-card__model {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
}

.statement-card__model-label {
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 700;
}

.statement-card__model-text {
  margin: 0;
  font-size: var(--font-size-sm);
}

.comb-student-tab__solve {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: stretch;
  gap: var(--space-4);
}

.comb-student-tab__error {
  padding: var(--space-3) var(--space-4);
  border: 1px solid color-mix(in srgb, var(--color-danger) 40%, var(--color-border));
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

@media (max-width: 960px) {
  .comb-student-tab__solve {
    grid-template-columns: 1fr;
  }
}
</style>
