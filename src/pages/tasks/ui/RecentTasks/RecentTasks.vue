<script setup lang="ts">
import { RouterLink } from "vue-router";
import type { RecentTask } from "@/shared/lib/recentTasks";
import { sideStaggerDelay } from "@/shared/lib/stagger";
import { UiSideCard } from "@/shared/ui";
import type { TaskMark } from "../../model/taskMarks";

defineProps<{ tasks: RecentTask[]; marks: Record<string, TaskMark> }>();
const emit = defineEmits<{ clear: []; open: [task: RecentTask, event: MouseEvent] }>();
</script>

<template>
  <UiSideCard title="Недавно открытые">
    <template #actions>
      <button type="button" class="recent-tasks__clear" @click="emit('clear')">Очистить</button>
    </template>
    <ul class="recent-tasks__list">
      <li
        v-for="(task, index) in tasks"
        :key="task.id"
        class="recent-tasks__item"
        :style="{ animationDelay: sideStaggerDelay(index) }"
      >
        <RouterLink
          class="recent-tasks__link"
          :to="{ name: 'task', params: { id: task.id } }"
          :title="task.name"
          @click="emit('open', task, $event)"
        >
          <svg
            v-if="marks[task.id] === 'solved'"
            class="recent-tasks__solved"
            viewBox="0 0 24 24"
            aria-label="решена"
          >
            <path d="M5 12.5 L10 17.5 L19 7" />
          </svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5 V12 L15 14" />
          </svg>
          <span class="recent-tasks__text">{{ task.name || "Без названия" }}</span>
        </RouterLink>
      </li>
    </ul>
  </UiSideCard>
</template>

<style scoped src="./RecentTasks.css"></style>
