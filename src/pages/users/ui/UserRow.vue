<script setup lang="ts">
import { computed } from "vue";
import { fullName, roleTitle, userInitials } from "@/entities/user";
import type { Role } from "@/shared/api";
import { UiMenuButton, UiSelect, type UiMenuItem } from "@/shared/ui";
import type { ManagedUser } from "../lib/userActions";
import { USER_ROLES } from "../lib/usersQuery";

const props = defineProps<{ user: ManagedUser; isSelf: boolean; canDelete: boolean }>();
const emit = defineEmits<{
  delete: [];
  roleChange: [role: Role];
}>();

const roleOptions = USER_ROLES.map((role) => ({ value: role, label: roleTitle(role) }));
const menuItems = computed<UiMenuItem[]>(() => [
  {
    id: "delete",
    label: "Удалить аккаунт",
    hint: props.isSelf ? "Свой аккаунт удалить нельзя" : undefined,
    disabled: !props.canDelete,
  },
]);

function selectRole(value: string) {
  const role = USER_ROLES.find((role) => role === value);
  if (role !== undefined) {
    emit("roleChange", role);
  }
}
</script>

<template>
  <li class="user-row">
    <span class="user-row__initials" aria-hidden="true">
      {{ userInitials(user.firstName, user.lastName, user.email) }}
    </span>
    <div class="user-row__details">
      <strong>{{ fullName(user.lastName, user.firstName, user.patronymic) }}</strong>
      <span>{{ user.email }}</span>
    </div>
    <UiSelect
      class="user-row__role"
      label="Роль"
      :model-value="user.profileRole"
      :options="roleOptions"
      :hint="isSelf ? 'Свою роль изменить нельзя' : 'Скоро'"
      disabled
      @update:model-value="selectRole"
    />
    <UiMenuButton
      class="user-row__actions"
      label="Действия"
      size="sm"
      :items="menuItems"
      @select="emit('delete')"
    />
  </li>
</template>

<style scoped>
.user-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
}

.user-row__initials {
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border-radius: 50%;
  background: var(--color-surface-muted);
}

.user-row__details {
  display: grid;
  flex: 1 1 12rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.user-row__details span {
  color: var(--color-text-muted);
}

.user-row__role {
  flex: 0 1 11rem;
  min-width: 0;
}

.user-row__actions {
  margin-inline-start: auto;
}
</style>
