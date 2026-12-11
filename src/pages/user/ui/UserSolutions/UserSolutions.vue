<script setup lang="ts">
import { RouterLink } from "vue-router";
import { UiBadge, UiButton, UiEmptyState } from "@/shared/ui";
import type { TaskAttempts } from "../../lib/taskAttempts";

defineProps<{
  groups: TaskAttempts[];
  hasMore: boolean;
  loadingMore: boolean;
  moreErrorText: string;
}>();
const emit = defineEmits<{ more: [] }>();
</script>

<template>
  <UiEmptyState v-if="groups.length === 0" text="Пользователь ещё не решал задачи." />
  <section v-else class="user-solutions" aria-label="Решения пользователя">
    <ul class="user-solutions__list">
      <li v-for="group in groups" :key="group.taskId" class="user-solutions__task">
        <div class="user-solutions__head">
          <RouterLink
            v-if="group.taskId !== ''"
            class="user-solutions__name"
            :to="{ name: 'task', params: { id: group.taskId } }"
          >
            {{ group.taskName }}
          </RouterLink>
          <span v-else class="user-solutions__name user-solutions__name--gone">
            {{ group.taskName }}
          </span>
          <UiBadge :tone="group.isSolved ? 'success' : 'neutral'">
            {{ group.isSolved ? "Решена" : "Не решена" }}
          </UiBadge>
        </div>
        <span v-if="group.category !== ''" class="user-solutions__category">
          {{ group.category }}
        </span>
        <div class="user-solutions__attempts">
          <span class="user-solutions__label">Попытки:</span>
          <RouterLink
            v-for="attempt in group.attempts"
            :key="attempt.id"
            class="user-solutions__attempt"
            :class="
              attempt.isCorrect ? 'user-solutions__attempt--ok' : 'user-solutions__attempt--fail'
            "
            :to="{ name: 'solution', params: { id: attempt.id } }"
            :aria-label="
              'Попытка ' + attempt.number + (attempt.isCorrect ? ', верно' : ', неверно')
            "
          >
            {{ attempt.number }}
          </RouterLink>
        </div>
      </li>
    </ul>
    <p v-if="moreErrorText !== ''" class="user-solutions__error" role="alert">
      {{ moreErrorText }}
    </p>
    <UiButton
      v-if="hasMore"
      class="user-solutions__more"
      :loading="loadingMore"
      @click="emit('more')"
    >
      Показать ещё
    </UiButton>
  </section>
</template>

<style scoped src="./UserSolutions.css"></style>
