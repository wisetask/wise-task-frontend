<script setup lang="ts">
import { markTitle, type TaskMark } from "../../model/taskMarks";

defineProps<{ mark: TaskMark }>();
</script>

<template>
  <span class="task-mark" :class="'task-mark--' + mark">
    <svg v-if="mark === 'solved'" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
    </svg>
    <svg v-else viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3" />
    </svg>
    {{ markTitle(mark) }}
  </span>
</template>

<style scoped src="./TaskMarkBadge.css"></style>
