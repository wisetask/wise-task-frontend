<script setup lang="ts">
import { computed } from "vue";
import { UiSideCard } from "@/shared/ui";
import { plural, type TaskListItem } from "../../model/taskList";
import { useLuckyTask } from "../../model/useLuckyTask";

const props = defineProps<{
  total: number | null;
  pick: () => Promise<TaskListItem | null>;
  compact?: boolean;
}>();
const emit = defineEmits<{ open: [task: TaskListItem, button: HTMLElement | null] }>();

const { rolling, failed, impatience, roll } = useLuckyTask(() => props.pick());

const text = computed(() => {
  if (rolling.value && impatience.value > 0) {
    return "Не торопите кубик 🎲";
  }
  if (failed.value) {
    return "Не вышло, попробуйте ещё";
  }
  if (props.total === null) {
    return "Из найденных задач";
  }
  return "Из " + props.total + " " + plural(props.total, "задачи", "задач", "задач");
});

async function onClick(event: MouseEvent) {
  const button = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  const task = await roll();
  if (task !== null) {
    emit("open", task, button);
  }
}
</script>

<template>
  <UiSideCard class="lucky-task" :class="{ 'lucky-task--compact': compact }">
    <button
      type="button"
      class="lucky-task__button"
      :class="{
        'lucky-task__button--rolling': rolling,
        'lucky-task__button--hop-a': rolling && impatience > 0 && impatience % 2 === 0,
        'lucky-task__button--hop-b': rolling && impatience % 2 === 1,
      }"
      :disabled="total === 0"
      :aria-busy="rolling"
      @click="onClick"
    >
      <svg class="lucky-task__die" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="3" y="3" width="26" height="26" rx="7" />
        <circle cx="10" cy="10" r="2.4" />
        <circle cx="22" cy="10" r="2.4" />
        <circle cx="16" cy="16" r="2.4" />
        <circle cx="10" cy="22" r="2.4" />
        <circle cx="22" cy="22" r="2.4" />
      </svg>
      <span class="lucky-task__words">
        <span class="lucky-task__title">Случайная задача</span>
        <span class="lucky-task__text">{{ text }}</span>
      </span>
    </button>
  </UiSideCard>
</template>

<style scoped src="./LuckyTask.css"></style>
