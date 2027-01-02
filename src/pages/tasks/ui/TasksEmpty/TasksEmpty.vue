<script setup lang="ts">
import { UiButton, UiEmptyState } from "@/shared/ui";
import { emptyListText, isFilterEmpty, type TaskFilter } from "../../model/taskList";

defineProps<{ filter: TaskFilter }>();
const emit = defineEmits<{ reset: [] }>();
</script>

<template>
  <UiEmptyState class="tasks-empty" :text="emptyListText(filter)">
    <template #art>
      <svg class="tasks-empty__art" viewBox="0 0 120 80" aria-hidden="true">
        <path d="M20 60 L50 20 L85 45" />
        <path class="tasks-empty__search" d="M85 45 L105 15" />
        <circle class="tasks-empty__node" cx="20" cy="60" r="7" />
        <circle class="tasks-empty__node" cx="50" cy="20" r="7" />
        <circle class="tasks-empty__node" cx="85" cy="45" r="7" />
        <circle cx="105" cy="15" r="7" class="tasks-empty__lost" />
      </svg>
    </template>
    <template v-if="!isFilterEmpty(filter)" #actions>
      <UiButton size="sm" @click="emit('reset')">Сбросить поиск</UiButton>
    </template>
  </UiEmptyState>
</template>

<style scoped src="./TasksEmpty.css"></style>
