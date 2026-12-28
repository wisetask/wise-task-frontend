<script setup lang="ts">
import { RouterLink } from "vue-router";
import { categoryStyle } from "@/shared/lib/categoryColor";
import { motionAllowed } from "@/shared/lib/motion";
import { moveSpotlight } from "@/shared/lib/moveSpotlight";
import { TaskGraphThumb } from "@/widgets/task-view";
import { attemptsText, groupSummary, type TaskGroup } from "../../model/solutionList";
import AttemptPath from "../AttemptPath.vue";

defineProps<{ group: TaskGroup; continuing: string; compact: boolean }>();
const emit = defineEmits<{ continue: [] }>();

const ALL_ATTEMPTS = 12;
const COMPACT_ATTEMPTS = 7;

function onMove(event: PointerEvent) {
  if (motionAllowed() && event.currentTarget instanceof HTMLElement) {
    moveSpotlight(event.currentTarget, event);
  }
}
</script>

<template>
  <article
    :id="'solution-card-' + group.key"
    class="solution-card"
    :style="categoryStyle(group.category)"
    @pointermove="onMove"
  >
    <div class="solution-card__main">
      <div class="solution-card__top">
        <span
          class="solution-card__state"
          :class="group.solved ? 'solution-card__state--ok' : 'solution-card__state--open'"
        >
          <svg v-if="group.solved" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
          </svg>
          <svg v-else viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="3" />
          </svg>
          {{ group.solved ? "Решена" : "Не решена" }}
        </span>
        <span v-if="group.category !== ''" class="solution-card__category">
          {{ group.category }}
        </span>
      </div>
      <RouterLink
        class="solution-card__name"
        :to="{ name: 'solution', params: { id: group.lastId } }"
      >
        {{ group.taskName }}
      </RouterLink>
      <p class="solution-card__summary">
        {{ groupSummary(group) }} · {{ attemptsText(group.attempts.length) }}
      </p>
      <AttemptPath :attempts="group.attempts" :limit="compact ? COMPACT_ATTEMPTS : ALL_ATTEMPTS" />
      <div class="solution-card__actions">
        <RouterLink
          class="solution-card__action solution-card__action--main"
          :to="{ name: 'solution', params: { id: group.lastId } }"
        >
          Последняя попытка
        </RouterLink>
        <RouterLink
          v-if="group.taskId !== null"
          class="solution-card__action"
          :to="{ name: 'task', params: { id: group.taskId } }"
        >
          Решить заново
        </RouterLink>
        <button
          v-if="group.taskId !== null && group.isGraph"
          type="button"
          class="solution-card__action"
          :class="{ 'solution-card__action--busy': continuing === group.key }"
          :disabled="continuing !== ''"
          @click="emit('continue')"
        >
          Продолжить с последнего решения
        </button>
      </div>
    </div>
    <TaskGraphThumb
      v-if="group.taskId !== null"
      class="solution-card__thumb"
      :task-id="group.taskId"
    />
  </article>
</template>

<style scoped src="./SolutionCard.css"></style>
