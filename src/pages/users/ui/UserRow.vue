<script setup lang="ts">
import { fullName, roleTitle, userInitials } from "@/entities/user";
import type { Role } from "@/shared/api";

defineProps<{
  user: {
    firstName: string;
    lastName: string;
    patronymic: string | null;
    email: string;
    profileRole: Role;
  };
}>();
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
    <span class="user-row__role">{{ roleTitle(user.profileRole) }}</span>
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

.user-row__details span,
.user-row__role {
  color: var(--color-text-muted);
}
</style>
