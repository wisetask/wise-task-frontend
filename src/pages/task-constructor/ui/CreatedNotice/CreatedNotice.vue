<script setup lang="ts">
import { RouterLink } from "vue-router";
import type { CreatedTask } from "../../model/useCreateTask";

defineProps<{ task: CreatedTask }>();
const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <div class="constructor__created" role="status">
    <svg class="constructor__created-mark" viewBox="0 0 64 48" aria-hidden="true">
      <path class="constructor__created-path" d="M10 26 L26 40 L54 10" pathLength="1" />
      <circle class="constructor__created-vertex" cx="10" cy="26" r="5" />
      <circle class="constructor__created-vertex" cx="26" cy="40" r="5" />
      <circle class="constructor__created-vertex" cx="54" cy="10" r="5" />
    </svg>
    <div class="constructor__created-text">
      <strong>Задача «{{ task.name }}» создана.</strong>
      <span>Черновик очищен, можно собирать следующую.</span>
    </div>
    <RouterLink class="constructor__created-link" :to="{ name: 'task', params: { id: task.id } }">
      Открыть задачу
    </RouterLink>
    <button
      type="button"
      class="constructor__created-close"
      aria-label="Скрыть"
      @click="emit('close')"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 4 L12 12 M12 4 L4 12" />
      </svg>
    </button>
  </div>
</template>

<style scoped src="./CreatedNotice.css"></style>
