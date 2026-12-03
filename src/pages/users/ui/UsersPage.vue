<script setup lang="ts">
import { onMounted } from "vue";
import { fullName, roleTitle, userInitials } from "@/entities/user";
import { UiButton, UiCard, UiEmptyState } from "@/shared/ui";
import { useUsersList } from "../model/useUsersList";

const { users, loading, error, loadPage } = useUsersList();

onMounted(() => {
  void loadPage(1);
});
</script>

<template>
  <section class="users">
    <h1>Пользователи</h1>

    <p v-if="loading" role="status">Загружаем пользователей…</p>
    <UiCard v-else-if="error" tone="danger">
      <p role="alert">Не удалось загрузить пользователей.</p>
      <div>
        <UiButton size="sm" @click="loadPage()">Повторить</UiButton>
      </div>
    </UiCard>
    <UiEmptyState v-else-if="users.length === 0" text="Никого не нашли" />
    <ul v-else class="users__list">
      <li v-for="user in users" :key="user.id" class="users__item">
        <span class="users__initials" aria-hidden="true">
          {{ userInitials(user.firstName, user.lastName, user.email) }}
        </span>
        <div class="users__details">
          <strong>{{ fullName(user.lastName, user.firstName, user.patronymic ?? null) }}</strong>
          <span>{{ user.email }}</span>
        </div>
        <span class="users__role">{{ roleTitle(user.profileRole) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.users {
  display: grid;
  gap: var(--space-4);
  max-width: 920px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4);
}

.users h1,
.users p {
  margin: 0;
}

.users__list {
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  list-style: none;
}

.users__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
}

.users__item + .users__item {
  border-top: 1px solid var(--color-border);
}

.users__initials {
  padding: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
}

.users__details {
  display: grid;
  flex: 1 1 12rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.users__details span,
.users__role {
  color: var(--color-text-muted);
}
</style>
