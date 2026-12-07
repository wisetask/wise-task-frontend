<script setup lang="ts">
import { computed, watch } from "vue";
import { RouterLink } from "vue-router";
import { canChangeTask, useUserStore } from "@/entities/user";
import { UiButton, UiEmptyState } from "@/shared/ui";
import { editPageMessage } from "../model/editPageMessage";
import { useEditTask } from "../model/useEditTask";
import TaskConstructorPage from "./TaskConstructorPage.vue";

const props = defineProps<{ id: string }>();

const userStore = useUserStore();
const { task, authorId, isUnsupported, loading, error, load } = useEditTask();

const message = computed(() =>
  editPageMessage({
    loading: loading.value,
    error: error.value,
    isUnsupported: isUnsupported.value,
    canChange: canChangeTask(userStore.user, authorId.value),
  }),
);
const canRetry = computed(() => error.value !== null);

watch(
  () => props.id,
  (id) => {
    load(id);
  },
  { immediate: true },
);
</script>

<template>
  <TaskConstructorPage v-if="message === '' && task !== null" :edit-task="task" />
  <main v-else class="task-edit">
    <UiEmptyState :text="message">
      <template #actions>
        <UiButton v-if="canRetry" size="sm" @click="load(id)">Повторить</UiButton>
        <RouterLink class="task-edit__back" :to="{ name: 'task', params: { id: id } }">
          Вернуться к задаче
        </RouterLink>
      </template>
    </UiEmptyState>
  </main>
</template>

<style scoped src="./TaskEditPage.css"></style>
