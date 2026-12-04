<script setup lang="ts">
import { roleTitle } from "@/entities/user";
import type { Role } from "@/shared/api";
import { UiButton, UiCard, UiCheckbox, UiTextField } from "@/shared/ui";
import { USER_ROLES, type UsersFilters, type UsersTextField } from "../lib/usersQuery";

const props = defineProps<{ filters: UsersFilters; canReset: boolean }>();
const emit = defineEmits<{
  textChange: [field: UsersTextField, value: string];
  rolesChange: [roles: Role[]];
  reset: [];
}>();

const textFields: { field: UsersTextField; label: string }[] = [
  { field: "lastName", label: "Фамилия" },
  { field: "firstName", label: "Имя" },
  { field: "patronymic", label: "Отчество" },
  { field: "email", label: "Почта" },
];

function toggleRole(role: Role, selected: boolean) {
  const roles = props.filters.roles;
  emit("rolesChange", selected ? [...roles, role] : roles.filter((value) => value !== role));
}
</script>

<template>
  <UiCard title="Фильтры">
    <div class="users-filters__fields">
      <UiTextField
        v-for="{ field, label } in textFields"
        :key="field"
        :label="label"
        :inputmode="field === 'email' ? 'email' : 'text'"
        :model-value="filters[field]"
        @update:model-value="emit('textChange', field, $event)"
      />
    </div>
    <div class="users-filters__actions">
      <fieldset class="users-filters__roles">
        <legend>Роли</legend>
        <div class="users-filters__checks">
          <UiCheckbox
            v-for="role in USER_ROLES"
            :key="role"
            :label="roleTitle(role)"
            :model-value="filters.roles.includes(role)"
            @update:model-value="toggleRole(role, $event)"
          />
        </div>
      </fieldset>
      <UiButton size="sm" :disabled="!canReset" @click="emit('reset')">Сбросить фильтры</UiButton>
    </div>
  </UiCard>
</template>

<style scoped>
.users-filters__fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  gap: var(--space-3);
}

.users-filters__actions,
.users-filters__checks {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.users-filters__actions {
  align-items: flex-end;
  justify-content: space-between;
}

.users-filters__roles {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.users-filters__roles legend {
  margin-bottom: var(--space-1);
  padding: 0;
  font-weight: 600;
}
</style>
