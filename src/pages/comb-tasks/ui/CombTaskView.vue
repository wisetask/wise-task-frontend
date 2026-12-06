<script setup lang="ts">
import { computed, inject, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  evaluateCombFormula,
  solveTaskInWorker,
  useCombTaskStorage,
  type SetNode,
} from "@/entities/combinatorics";
import CombTaskAnswerPanel from "./CombTaskAnswerPanel.vue";
import CombTaskAttempts, { type AttemptItem } from "./CombTaskAttempts.vue";
import CombTaskEmpty from "./CombTaskEmpty.vue";

const route = useRoute();
const storage = useCombTaskStorage();

const markTaskSolved = inject<(id: string) => void>("comb:markSolved", () => {});

const answerInput = ref("");
const attempts = ref<AttemptItem[]>([]);
const isChecking = ref(false);
let attemptSeq = 0;

const selectedTask = computed(() => {
  const id = String(route.params.id ?? "");
  return id ? storage.getById(id) : undefined;
});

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
  }
}

const sourceSetSummary = computed(() =>
  selectedTask.value ? describeSet(selectedTask.value.sourceSet) : "",
);

watch(
  () => route.params.id,
  () => {
    answerInput.value = "";
    attempts.value = [];
    isChecking.value = false;
  },
);

async function onCheckAnswer(rawAnswer: string) {
  const task = selectedTask.value;
  if (!task || isChecking.value) return;

  const checkingTaskId = task.id;
  let userValue: number;

  try {
    userValue = evaluateCombFormula(rawAnswer);
  } catch {
    return;
  }

  isChecking.value = true;

  try {
    const expected = await solveTaskInWorker(task);
    if (selectedTask.value?.id !== checkingTaskId) return;

    const isCorrect = userValue === expected.valid;
    const time = new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });

    attempts.value = [
      {
        id: ++attemptSeq,
        time,
        formula: rawAnswer,
        computedValue: userValue,
        isCorrect,
        totalSpace: expected.total,
        durationMs: expected.durationMs,
      },
      ...attempts.value,
    ];

    if (isCorrect) {
      markTaskSolved(task.id);
    }
  } finally {
    if (selectedTask.value?.id === checkingTaskId) {
      isChecking.value = false;
    }
  }
}
</script>

<template>
  <div v-if="selectedTask" class="comb-workspace">
    <div class="comb-workspace__container">
      <article class="statement-card">
        <div class="statement-card__meta">
          <span v-if="selectedTask.metadata.category" class="statement-card__badge">
            {{ selectedTask.metadata.category }}
          </span>
          <span
            v-for="tag in selectedTask.metadata.tags ?? []"
            :key="tag"
            class="statement-card__tag"
          >
            #{{ tag }}
          </span>
        </div>

        <h1 class="statement-card__title">{{ selectedTask.metadata.name }}</h1>

        <div class="statement-card__desc">
          <p v-for="(line, idx) in selectedTask.metadata.desc.split('\n')" :key="idx">
            {{ line }}
          </p>
        </div>

        <div class="statement-card__model">
          <span class="statement-card__model-label">Пространство элементарных исходов</span>
          <p class="statement-card__model-text">{{ sourceSetSummary }}</p>
        </div>
      </article>

      <div class="comb-workspace__solve">
        <CombTaskAnswerPanel
          v-model="answerInput"
          class="comb-workspace__calc"
          :loading="isChecking"
          @submit="onCheckAnswer"
        />

        <CombTaskAttempts
          class="comb-workspace__attempts"
          :attempts="attempts"
          :is-computing="isChecking"
          @reuse="answerInput = $event"
          @clear="attempts = []"
        />
      </div>
    </div>
  </div>

  <CombTaskEmpty v-else />
</template>

<style scoped>
.comb-workspace {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  padding: var(--space-5);
  overflow-y: auto;
}

.comb-workspace__container {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
  max-width: 860px;
  margin: auto;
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
  line-height: 1.3;
}

.statement-card__desc {
  color: var(--color-text);
  font-size: var(--font-size-md);
  line-height: 1.65;
}

.statement-card__desc p {
  margin: 0 0 var(--space-2);
}

.statement-card__desc p:last-child {
  margin-bottom: 0;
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
  color: var(--color-text);
  font-size: var(--font-size-sm);
  line-height: 1.45;
}

.comb-workspace__solve {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
}

.comb-workspace__solve {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: stretch;
  gap: var(--space-4);
}

.comb-workspace__calc,
.comb-workspace__attempts {
  min-width: 0;
  height: 100%;
}

@media (max-width: 960px) {
  .comb-workspace__solve {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .comb-workspace {
    padding: var(--space-3);
  }

  .statement-card {
    padding: var(--space-4);
  }

  .statement-card__title {
    font-size: 19px;
  }
}
</style>
