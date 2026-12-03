<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from "vue";
import { fullName, roleTitle } from "@/entities/user";
import { UiButton } from "@/shared/ui";
import type { UserAction } from "../lib/userActions";

const props = defineProps<{
  action: UserAction;
  pending: boolean;
  failed: boolean;
  canConfirm: boolean;
}>();
const emit = defineEmits<{ cancel: []; confirm: [] }>();
const dialog = ref<HTMLDialogElement | null>(null);
const titleId = useId();
const detailsId = useId();

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(close);

function close() {
  if (dialog.value?.open) {
    dialog.value.close();
  }
}

function cancel() {
  if (!props.pending) {
    close();
    emit("cancel");
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="user-action"
    :aria-labelledby="titleId"
    :aria-describedby="detailsId"
    @cancel.prevent="cancel"
  >
    <form class="user-action__content" @submit.prevent="emit('confirm')">
      <h2 :id="titleId">
        {{ action.kind === "delete" ? "Удалить аккаунт?" : "Подтвердить смену роли?" }}
      </h2>
      <div :id="detailsId" class="user-action__details">
        <p>
          <strong>{{
            fullName(action.user.lastName, action.user.firstName, action.user.patronymic)
          }}</strong>
          <span>{{ action.user.email }}</span>
        </p>
        <p v-if="action.kind === 'delete'">
          Решения пользователя сохранятся. Отменить удаление аккаунта нельзя
        </p>
        <p v-else>Назначить роль «{{ roleTitle(action.role) }}» этому пользователю?</p>
      </div>
      <p v-if="failed" class="user-action__error" role="alert">
        {{
          action.kind === "delete"
            ? "Не удалось удалить аккаунт. Попробуйте ещё раз."
            : "Не удалось изменить роль. Попробуйте ещё раз."
        }}
      </p>
      <div class="user-action__buttons">
        <UiButton autofocus :disabled="pending" @click="cancel">Отмена</UiButton>
        <UiButton
          type="submit"
          :variant="action.kind === 'delete' ? 'danger' : 'primary'"
          :disabled="!canConfirm"
          :loading="pending"
        >
          {{ action.kind === "delete" ? "Удалить аккаунт" : "Подтвердить" }}
        </UiButton>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.user-action {
  box-sizing: border-box;
  width: min(28rem, calc(100% - var(--space-6)));
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-popover);
}

.user-action::backdrop {
  background: rgb(0 0 0 / 45%);
}

.user-action__content,
.user-action__details {
  display: grid;
  gap: var(--space-3);
}

.user-action h2,
.user-action p {
  margin: 0;
  overflow-wrap: anywhere;
}

.user-action__details span {
  display: block;
  color: var(--color-text-muted);
}

.user-action__error {
  color: var(--color-danger);
}

.user-action__buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-2);
}
</style>
