<script setup lang="ts">
import { computed, onScopeDispose, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import type { Role } from "@/shared/api";
import { UiButton, UiCard, UiEmptyState } from "@/shared/ui";
import {
  queryFromUsers,
  usersFromQuery,
  type UsersFilters as FilterValues,
  type UsersTextField,
} from "../lib/usersQuery";
import { useUsersList } from "../model/useUsersList";
import UserRow from "./UserRow.vue";
import UsersFilters from "./UsersFilters.vue";

const TEXT_DELAY = 300;
const route = useRoute();
const router = useRouter();
const { users, pagination, loading, error, loadPage } = useUsersList();
const applied = computed(() => usersFromQuery(route.query));
const appliedQueryKey = computed(() => JSON.stringify(queryFromUsers(applied.value)));
const draft = ref(applied.value.filters);
let textTimer: ReturnType<typeof setTimeout> | undefined;

const filtersChanged = computed(
  () =>
    JSON.stringify(queryFromUsers({ filters: draft.value, page: 1 })) !==
    JSON.stringify(queryFromUsers({ filters: applied.value.filters, page: 1 })),
);
const canReset = computed(
  () =>
    appliedQueryKey.value !== "{}" || Object.values(draft.value).some((value) => value.length > 0),
);

function cancelTextTimer() {
  clearTimeout(textTimer);
  textTimer = undefined;
}

function navigate(page: number, filters: FilterValues = applied.value.filters) {
  void router.push({ query: queryFromUsers({ filters, page }) });
}

function applyFilters() {
  cancelTextTimer();
  if (filtersChanged.value) {
    navigate(1, draft.value);
  }
}

function changeText(field: UsersTextField, value: string) {
  draft.value = { ...draft.value, [field]: value };
  cancelTextTimer();
  if (filtersChanged.value) {
    textTimer = setTimeout(applyFilters, TEXT_DELAY);
  }
}

function changeRoles(roles: Role[]) {
  draft.value = { ...draft.value, roles };
  if (textTimer === undefined) {
    applyFilters();
  }
}

function resetFilters() {
  cancelTextTimer();
  draft.value = usersFromQuery({}).filters;
  navigate(1, draft.value);
}

watch(
  () => route.fullPath,
  () => {
    cancelTextTimer();
    draft.value = applied.value.filters;
  },
);
watch(appliedQueryKey, () => void loadPage(applied.value), { immediate: true });
onScopeDispose(cancelTextTimer);
</script>

<template>
  <section class="users">
    <h1>Пользователи</h1>
    <UsersFilters
      :filters="draft"
      :can-reset="canReset"
      @text-change="changeText"
      @roles-change="changeRoles"
      @reset="resetFilters"
    />

    <div v-if="loading" role="status" aria-label="Загружаем пользователей" class="users__list">
      <div v-for="row in 6" :key="row" class="users__skeleton" aria-hidden="true">
        <span class="users__skeleton-avatar" />
        <span class="users__skeleton-text" />
      </div>
    </div>
    <UiCard v-else-if="error" tone="danger">
      <p role="alert">Не удалось загрузить пользователей.</p>
      <div>
        <UiButton size="sm" @click="loadPage()">Повторить</UiButton>
      </div>
    </UiCard>
    <UiEmptyState v-else-if="users.length === 0" text="Никого не нашли">
      <template v-if="canReset" #actions>
        <UiButton size="sm" @click="resetFilters">Сбросить фильтры</UiButton>
      </template>
    </UiEmptyState>
    <ul v-else class="users__list">
      <UserRow v-for="user in users" :key="user.id" :user="user" />
    </ul>

    <div v-if="!loading && !error && pagination" class="users__footer">
      <p v-if="pagination.totalCount !== null" role="status">Найдено {{ pagination.totalCount }}</p>
      <nav
        v-if="pagination.totalPages !== 0"
        class="users__pager"
        aria-label="Страницы пользователей"
      >
        <UiButton
          size="sm"
          :disabled="filtersChanged || applied.page <= 1 || !pagination.hasPrevious"
          @click="navigate(applied.page - 1)"
        >
          Назад
        </UiButton>
        <span>
          Страница {{ applied.page }}
          <template v-if="pagination.totalPages !== null">из {{ pagination.totalPages }}</template>
        </span>
        <UiButton
          size="sm"
          :disabled="filtersChanged || !pagination.hasNext"
          @click="navigate(applied.page + 1)"
        >
          Вперёд
        </UiButton>
      </nav>
    </div>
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

.users__list > * + * {
  border-top: 1px solid var(--color-border);
}

.users__skeleton {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
}

.users__skeleton-avatar,
.users__skeleton-text {
  background: var(--color-surface-muted);
}

.users__skeleton-avatar {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
}

.users__skeleton-text {
  width: min(60%, 14rem);
  height: 1rem;
  border-radius: var(--radius-sm);
}

.users__footer,
.users__pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.users__footer {
  justify-content: space-between;
  color: var(--color-text-muted);
}
</style>
