<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { backdropsAllowed } from "@/shared/lib/backdrops";
import { UiEmptyState, UiIcon } from "@/shared/ui";
import { useCombTaskSolve } from "../model/useCombTaskSolve";
import CombTaskAnswerPanel from "./CombTaskAnswerPanel.vue";
import CombTaskAttempts from "./CombTaskAttempts.vue";

const { isReady, task, sourceSetSummary, answerInput, attempts, isChecking, submitFormula } =
  useCombTaskSolve();

const backdrops = computed(() => backdropsAllowed());
const flashError = ref(false);
let errorTimer = 0;

function isAttemptCorrect(attempt: unknown): boolean {
  if (!attempt || typeof attempt !== "object") return false;
  if ("isCorrect" in attempt) return Boolean((attempt as { isCorrect?: unknown }).isCorrect);
  if ("passed" in attempt) return Boolean((attempt as { passed?: unknown }).passed);
  if ("status" in attempt) return (attempt as { status?: unknown }).status === "solved";
  return false;
}

const isSolved = computed(() => attempts.value.some((item) => isAttemptCorrect(item)));

watch(
  () => attempts.value.length,
  (nextLen, prevLen) => {
    window.clearTimeout(errorTimer);
    if (nextLen <= prevLen || nextLen === 0) {
      flashError.value = false;
      return;
    }
    const last = attempts.value[0];
    if (!isAttemptCorrect(last)) {
      flashError.value = true;
      errorTimer = window.setTimeout(() => {
        flashError.value = false;
      }, 900);
    } else {
      flashError.value = false;
    }
  },
);

onBeforeUnmount(() => {
  window.clearTimeout(errorTimer);
});
</script>

<template>
  <div class="comb-task-page">
    <div v-if="backdrops" class="comb-solve-bg" aria-hidden="true" />

    <header class="comb-task-topbar">
      <RouterLink :to="{ name: 'comb-tasks' }" class="comb-task-topbar__back">
        <UiIcon name="arrowLeft" :size="16" />
        <span>К списку задач</span>
      </RouterLink>

      <div v-if="task" class="comb-task-topbar__crumb">
        <span v-if="task.metadata.category" class="comb-task-topbar__cat">
          {{ task.metadata.category }}
        </span>
        <span class="comb-task-topbar__sep">/</span>
        <span class="comb-task-topbar__name">{{ task.metadata.name }}</span>
      </div>
    </header>

    <div v-if="!isReady" class="comb-task-page__loading">Загружаем задачу...</div>

    <div v-else-if="task" class="comb-workspace">
      <article class="statement-card">
        <div class="statement-card__meta">
          <span v-if="task.metadata.category" class="statement-card__badge">
            {{ task.metadata.category }}
          </span>
          <span v-for="tag in task.metadata.tags ?? []" :key="tag" class="statement-card__tag">
            #{{ tag }}
          </span>
        </div>

        <h1 class="statement-card__title">{{ task.metadata.name }}</h1>

        <div class="statement-card__desc">
          <p v-for="(line, idx) in task.metadata.desc.split('\n')" :key="idx">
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
          :class="{
            'comb-workspace__calc--checking': isChecking,
            'comb-workspace__calc--solved': isSolved && !isChecking,
            'comb-workspace__calc--error': flashError && !isChecking,
          }"
          :mode="task.verifierOptions?.mode"
          :loading="isChecking"
          @submit="submitFormula"
        />

        <CombTaskAttempts
          class="comb-workspace__attempts"
          :class="{
            'comb-workspace__attempts--checking': isChecking,
            'comb-workspace__attempts--solved': isSolved && !isChecking,
          }"
          :attempts="attempts"
          :is-computing="isChecking"
          @reuse="answerInput = $event"
          @clear="attempts = []"
        />
      </div>
    </div>

    <div v-else class="comb-task-page__empty">
      <UiEmptyState text="Задача не найдена или была удалена.">
        <template #actions>
          <RouterLink :to="{ name: 'comb-tasks' }" class="comb-task-topbar__back">
            Вернуться к каталогу
          </RouterLink>
        </template>
      </UiEmptyState>
    </div>
  </div>
</template>

<style scoped>
.comb-task-page {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100%;
  background: var(--color-page);
  color: var(--color-text);
}

/* Полностью статичный чистый фон-тетрадь */
.comb-solve-bg {
  position: fixed;
  top: var(--header-height);
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  pointer-events: none;
  background-image:
    radial-gradient(
      ellipse 70% 45% at 50% 18%,
      color-mix(in srgb, var(--color-accent) 10%, transparent),
      transparent 70%
    ),
    radial-gradient(
      color-mix(in srgb, var(--color-accent) 24%, var(--color-border)) 1.15px,
      transparent 1.15px
    );
  background-size:
    100% 100%,
    28px 28px;
  mask-image: radial-gradient(ellipse at 50% 40%, rgb(0 0 0 / 35%) 28%, black 82%);
}

.comb-task-topbar {
  position: sticky;
  top: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 52px;
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: color-mix(in srgb, var(--color-surface) 92%, transparent);
  backdrop-filter: blur(8px);
  user-select: none;
}

.comb-task-topbar__back {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-decoration: none;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}

.comb-task-topbar__back:hover {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
}

.comb-task-topbar__crumb {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.comb-task-topbar__cat {
  flex-shrink: 0;
  font-weight: 600;
}

.comb-task-topbar__name {
  overflow: hidden;
  color: var(--color-text);
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.comb-task-page__loading,
.comb-task-page__empty {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
  color: var(--color-text-muted);
}

.comb-workspace {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: var(--space-5) var(--space-4);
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
  font-size: 24px;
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
  user-select: none;
}

.statement-card__model-text {
  margin: 0;
  color: var(--color-text);
  font-size: var(--font-size-sm);
  line-height: 1.45;
}

.comb-workspace__solve {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: stretch;
  gap: var(--space-4);
}

.comb-workspace__calc,
.comb-workspace__attempts {
  position: relative;
  min-width: 0;
  height: 100%;
  border-radius: var(--radius-lg);
  transition:
    border-color 420ms var(--ease-out),
    box-shadow 420ms var(--ease-out);
}

/* Акцент на самих карточках вместо мигания фона */
.comb-workspace__calc--checking,
.comb-workspace__attempts--checking {
  border-color: color-mix(in srgb, var(--color-accent) 60%, var(--color-border));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-accent) 25%, transparent);
}

.comb-workspace__calc--checking::after {
  content: "";
  position: absolute;
  right: 14px;
  bottom: 0;
  left: 14px;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, var(--color-accent), transparent);
  background-size: 50% 100%;
  background-repeat: no-repeat;
  animation: calc-scan 950ms var(--ease-out) infinite;
}

.comb-workspace__calc--solved,
.comb-workspace__attempts--solved {
  border-color: color-mix(in srgb, var(--color-success) 55%, var(--color-border));
  box-shadow: 0 8px 24px color-mix(in srgb, var(--color-success) 12%, transparent);
}

.comb-workspace__calc--error {
  border-color: color-mix(in srgb, var(--color-accent-secondary) 70%, var(--color-border));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent-secondary) 18%, transparent);
}

@keyframes calc-scan {
  from {
    background-position: -60% 0;
  }
  to {
    background-position: 160% 0;
  }
}

@media (max-width: 960px) {
  .comb-workspace__solve {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .comb-task-topbar {
    padding-left: 56px;
  }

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
