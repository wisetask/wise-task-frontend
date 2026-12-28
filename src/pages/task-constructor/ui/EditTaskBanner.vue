<script setup lang="ts">
import { UiButton } from "@/shared/ui";

defineProps<{ taskId: string; taskName: string }>();
</script>

<template>
  <div class="edit-banner" role="note">
    <svg class="edit-banner__icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4" />
    </svg>
    <div class="edit-banner__text">
      <strong>Вы изменяете задачу «{{ taskName }}».</strong>
      <span>
        Студенты увидят новую версию сразу после сохранения. Старые решения не пересчитываются.
      </span>
    </div>
    <UiButton class="edit-banner__back" size="sm" :to="{ name: 'task', params: { id: taskId } }">
      Отменить
    </UiButton>
  </div>
</template>

<style scoped src="./EditTaskBanner.css"></style>
