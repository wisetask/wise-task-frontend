<script setup lang="ts">
import { RouterLink } from "vue-router";

defineProps<{ taskId: string }>();
</script>

<template>
  <RouterLink class="task-edit-link" :to="{ name: 'task-edit', params: { id: taskId } }">
    <svg class="task-edit-link__icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4" />
    </svg>
    Изменить задачу
  </RouterLink>
</template>

<style scoped src="./TaskEditLink.css"></style>
