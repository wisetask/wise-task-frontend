<script setup lang="ts">
import { RouterLink } from "vue-router";
import type { RecentTask } from "@/shared/lib/recentTasks";
import { UiButton, UiScrollRow } from "@/shared/ui";
import type { TaskMark } from "../../model/taskMarks";

defineProps<{ tasks: RecentTask[]; marks: Record<string, TaskMark> }>();
const emit = defineEmits<{ clear: []; open: [task: RecentTask, event: MouseEvent] }>();
</script>

<template>
  <section class="recent-row" aria-label="Недавно открытые">
    <span class="recent-row__title" aria-hidden="true">Недавние</span>
    <UiScrollRow tag="ul">
      <li v-for="task in tasks" :key="task.id">
        <RouterLink
          class="recent-row__link"
          :to="{ name: 'task', params: { id: task.id } }"
          @click="emit('open', task, $event)"
        >
          <svg
            v-if="marks[task.id] === 'solved'"
            class="recent-row__solved"
            viewBox="0 0 24 24"
            aria-label="решена"
          >
            <path d="M5 12.5 L10 17.5 L19 7" />
          </svg>
          <span class="recent-row__name">{{ task.name || "Без названия" }}</span>
        </RouterLink>
      </li>
      <li>
        <UiButton size="xs" @click="emit('clear')">Очистить</UiButton>
      </li>
    </UiScrollRow>
  </section>
</template>

<style scoped src="./RecentRow.css"></style>
