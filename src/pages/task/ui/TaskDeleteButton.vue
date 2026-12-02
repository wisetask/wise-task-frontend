<script setup lang="ts">
import { ref } from "vue";
import { apolloClient } from "@/shared/api";
import { UiButton } from "@/shared/ui";
import { DeleteTaskMutation } from "../api/deleteTask";
import { deleteErrorText } from "../model/taskDelete";

const props = defineProps<{ taskId: string; taskName: string }>();

const emit = defineEmits<{ deleted: [] }>();

const confirming = ref(false);
const deleting = ref(false);
const errorText = ref("");

async function onDelete() {
  deleting.value = true;
  errorText.value = "";
  try {
    await apolloClient.mutate({ mutation: DeleteTaskMutation, variables: { id: props.taskId } });
    emit("deleted");
  } catch (caught) {
    errorText.value = deleteErrorText(caught);
    confirming.value = false;
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <div class="task-delete">
    <button v-if="!confirming" type="button" class="task-delete__open" @click="confirming = true">
      Удалить задачу
    </button>
    <div v-else class="task-delete__confirm" role="alert">
      <span>
        Удалить «{{ taskName }}»? Попытки студентов останутся без задачи. Отменить нельзя.
      </span>
      <div class="task-delete__actions">
        <UiButton variant="danger" size="sm" :loading="deleting" @click="onDelete">
          Удалить
        </UiButton>
        <UiButton size="sm" :disabled="deleting" @click="confirming = false">Отмена</UiButton>
      </div>
    </div>
    <p v-if="errorText !== ''" class="task-delete__error" role="alert">{{ errorText }}</p>
  </div>
</template>

<style scoped>
.task-delete {
  display: grid;
  gap: var(--space-2);
}

.task-delete__open {
  justify-self: start;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.task-delete__open:hover {
  color: var(--color-danger);
}

.task-delete__open:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.task-delete__confirm {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--graph-red-stroke);
  border-radius: var(--radius-md);
  background: var(--graph-red-fill);
  font-size: var(--font-size-sm);
}

.task-delete__actions {
  display: flex;
  gap: var(--space-2);
}

.task-delete__error {
  margin: 0;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}
</style>
