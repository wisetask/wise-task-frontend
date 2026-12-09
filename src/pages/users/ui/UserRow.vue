<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { fullName, roleTitle, userInitials } from "@/entities/user";
import type { Role } from "@/shared/api";
import { UiMenuButton, UiSelect, type UiMenuItem } from "@/shared/ui";
import type { ManagedUser } from "../lib/userActions";
import { USER_ROLES } from "../lib/usersQuery";

const props = defineProps<{
  user: ManagedUser;
  isSelf: boolean;
  canManage: boolean;
  requestedRole?: Role;
}>();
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
    disabled: !props.canManage,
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
  <tr class="user-row" role="row">
    <td class="user-row__name" role="cell">
      <div class="user-row__identity">
        <span class="user-row__initials" aria-hidden="true">
          {{ userInitials(user.firstName, user.lastName, user.email) }}
        </span>
        <RouterLink class="user-row__link" :to="{ name: 'user', params: { id: user.id } }">
          {{ fullName(user.lastName, user.firstName, user.patronymic) }}
        </RouterLink>
      </div>
    </td>
    <td class="user-row__email" role="cell">{{ user.email }}</td>
    <td role="cell">
      <UiSelect
        label="Роль"
        :model-value="requestedRole ?? user.profileRole"
        :options="roleOptions"
        :hint="isSelf ? 'Свою роль изменить нельзя' : undefined"
        :disabled="!canManage"
        @update:model-value="selectRole"
      />
    </td>
    <td role="cell">
      <UiMenuButton label="Действия" size="sm" :items="menuItems" @select="emit('delete')" />
    </td>
  </tr>
</template>

<style scoped>
.user-row td {
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-border);
  overflow-wrap: anywhere;
}

.user-row__link {
  color: var(--color-text);
  font-weight: 700;
  text-decoration: none;
}

.user-row__link:hover {
  color: var(--color-accent);
  text-decoration: underline;
}

.user-row__link:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.user-row__identity {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-3);
}

.user-row__initials {
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border-radius: 50%;
  background: var(--color-surface-muted);
}

.user-row__email {
  color: var(--color-text-muted);
}

@media (max-width: 48rem) {
  .user-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
  }

  .user-row td {
    padding: 0;
    border: 0;
  }

  .user-row__name,
  .user-row__email {
    grid-column: 1 / -1;
  }
}
</style>
