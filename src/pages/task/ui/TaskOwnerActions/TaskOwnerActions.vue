<script setup lang="ts">
import { nextTick, ref } from "vue";
import { UiButton } from "@/shared/ui";
import { useDeleteTask } from "../../model/useDeleteTask";

const props = defineProps<{ taskId: string; taskName: string }>();

const emit = defineEmits<{ deleted: [] }>();

const { confirming, deleting, errorText, remove } = useDeleteTask(
  () => props.taskId,
  () => emit("deleted"),
);

const confirmElement = ref<HTMLElement | null>(null);

async function askConfirm() {
  confirming.value = true;
  await nextTick();
  confirmElement.value?.scrollIntoView({ block: "nearest" });
}
</script>

<template>
  <div class="task-owner">
    <div v-if="!confirming" class="task-owner__row">
      <UiButton
        class="task-owner__button"
        size="sm"
        aria-label="Изменить задачу"
        :to="{ name: 'task-edit', params: { id: taskId } }"
      >
        <svg class="task-owner__icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4" />
        </svg>
        Изменить
      </UiButton>
      <UiButton
        class="task-owner__button"
        variant="danger-quiet"
        size="sm"
        aria-label="Удалить задачу"
        @click="askConfirm"
      >
        <svg class="task-owner__icon" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M3 4.5 H13 M6.5 4.5 V3 H9.5 V4.5 M4.5 4.5 L5 13 H11 L11.5 4.5 M7 7 V10.5 M9 7 V10.5"
          />
        </svg>
        Удалить
      </UiButton>
    </div>
    <div v-else ref="confirmElement" class="task-owner__confirm" role="alert">
      <span>
        Удалить «{{ taskName }}»? Попытки студентов останутся без задачи. Отменить нельзя.
      </span>
      <div class="task-owner__row">
        <UiButton variant="danger" size="sm" :loading="deleting" @click="remove">Удалить</UiButton>
        <UiButton size="sm" :disabled="deleting" @click="confirming = false">Отмена</UiButton>
      </div>
    </div>
    <p v-if="errorText !== ''" class="task-owner__error" role="alert">{{ errorText }}</p>
  </div>
</template>

<style scoped src="./TaskOwnerActions.css"></style>
