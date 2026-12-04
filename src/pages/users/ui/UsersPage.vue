<script setup lang="ts">
import { computed, nextTick, onScopeDispose, ref, shallowRef, watch } from "vue";
import {
  isNavigationFailure,
  NavigationFailureType,
  onBeforeRouteLeave,
  useRoute,
  useRouter,
  type RouteLocationNormalized,
} from "vue-router";
import { useUserStore } from "@/entities/user";
import type { Role } from "@/shared/api";
import { UiButton, UiCard, UiEmptyState } from "@/shared/ui";
import { changeUserRole, deleteUserProfile } from "../api/profiles";
import {
  canManageUser,
  canPrepareRoleChange,
  type ManagedUser,
  type UserAction,
} from "../lib/userActions";
import {
  queryFromUsers,
  usersFromQuery,
  type UsersFilters as FilterValues,
  type UsersTextField,
} from "../lib/usersQuery";
import { useUsersList } from "../model/useUsersList";
import UserActionDialog from "./UserActionDialog.vue";
import UserRow from "./UserRow.vue";
import UsersFilters from "./UsersFilters.vue";

const TEXT_DELAY = 300;
const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { users, pagination, loading, error, loadPage, invalidatePendingPages } = useUsersList();
const applied = computed(() => usersFromQuery(route.query));
const appliedQueryKey = computed(() => JSON.stringify(queryFromUsers(applied.value)));
const draft = ref(applied.value.filters);
const action = shallowRef<UserAction | null>(null);
const actionPending = ref(false);
const actionFailed = ref(false);
const completedAction = ref<UserAction["kind"] | null>(null);
const heading = ref<HTMLHeadingElement | null>(null);
let textTimer: ReturnType<typeof setTimeout> | undefined;
let actionRefreshKey: string | null = null;
let pageCorrection: { key: string; page: number } | null = null;
let pageReplacement: { fullPath: string; interruptedByNavigation: boolean } | null = null;
let navigatingTo: RouteLocationNormalized | null = null;
let actionFocusPending = false;
let active = true;

const filtersChanged = computed(
  () =>
    JSON.stringify(queryFromUsers({ filters: draft.value, page: 1 })) !==
    JSON.stringify(queryFromUsers({ filters: applied.value.filters, page: 1 })),
);
const canReset = computed(
  () =>
    appliedQueryKey.value !== "{}" || Object.values(draft.value).some((value) => value.length > 0),
);
const canConfirm = computed(() => {
  const selected = action.value;
  return selected?.kind === "role"
    ? canPrepareRoleChange(userStore.user, selected.user, selected.role)
    : selected !== null && canManageUser(userStore.user, selected.user.id);
});
const pageOutOfRange = computed(() => {
  const totalPages = pagination.value?.totalPages ?? 0;
  return totalPages > 0 && applied.value.page > totalPages;
});

function cancelTextTimer() {
  clearTimeout(textTimer);
  textTimer = undefined;
}

function navigate(page: number, filters: FilterValues = applied.value.filters) {
  pageCorrection = null;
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

function openDelete(user: ManagedUser) {
  if (!actionPending.value && canManageUser(userStore.user, user.id)) {
    actionFailed.value = false;
    action.value = { kind: "delete", user };
  }
}

function openRoleChange(user: ManagedUser, role: Role) {
  if (!actionPending.value && canPrepareRoleChange(userStore.user, user, role)) {
    actionFailed.value = false;
    action.value = { kind: "role", user, role };
  }
}

function closeAction() {
  if (!actionPending.value) {
    action.value = null;
  }
}

function restoreActionFocus() {
  if (actionFocusPending && active && navigatingTo === null) {
    actionFocusPending = false;
    heading.value?.focus();
  }
}

async function applyPageCorrection() {
  const correction = pageCorrection;
  if (
    !active ||
    navigatingTo !== null ||
    pageReplacement !== null ||
    correction === null ||
    correction.key !== appliedQueryKey.value ||
    filtersChanged.value
  ) {
    return;
  }
  const query = queryFromUsers({ filters: applied.value.filters, page: correction.page });
  const replacement = {
    fullPath: router.resolve({ query }).fullPath,
    interruptedByNavigation: false,
  };
  pageReplacement = replacement;
  let retryAfterNavigation = false;
  try {
    const failure = await router.replace({ query });
    retryAfterNavigation =
      replacement.interruptedByNavigation &&
      isNavigationFailure(failure, NavigationFailureType.cancelled);
  } finally {
    pageReplacement = null;
    if (!retryAfterNavigation && pageCorrection === correction) {
      pageCorrection = null;
    }
  }
  if (retryAfterNavigation) {
    await applyPageCorrection();
  }
}

function trackNavigation(to: RouteLocationNormalized) {
  navigatingTo = to;
  if (pageReplacement !== null) {
    pageReplacement.interruptedByNavigation = true;
  }
}

function resumeAfterNavigation(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  const usersRoute = from.matched.at(-1);
  if (
    navigatingTo !== null &&
    (to === navigatingTo || to.matched.at(-1) === usersRoute) &&
    router.currentRoute.value.matched.at(-1) === usersRoute
  ) {
    navigatingTo = null;
    void nextTick(() => {
      restoreActionFocus();
      return applyPageCorrection();
    });
  }
}

async function loadAppliedPage() {
  const state = applied.value;
  const key = appliedQueryKey.value;
  const refreshAfterAction = actionRefreshKey === key;
  if (!refreshAfterAction) {
    actionRefreshKey = null;
  }
  pageCorrection = null;
  const result = await loadPage(state);
  if (result === undefined || appliedQueryKey.value !== key) {
    return;
  }
  actionRefreshKey = null;

  const totalPages = result.pagination?.totalPages ?? null;
  let page = state.page;
  if (totalPages !== null && totalPages > 0 && page > totalPages) {
    page = totalPages;
  } else if (refreshAfterAction && page > 1 && !result.items?.length) {
    page = totalPages === 0 ? 1 : page - 1;
  }
  if (page !== state.page) {
    pageCorrection = { key, page };
    await applyPageCorrection();
  }
}

async function confirmAction() {
  const selected = action.value;
  if (actionPending.value || selected === null || !canConfirm.value) {
    return;
  }
  actionPending.value = true;
  actionFailed.value = false;
  completedAction.value = null;
  try {
    if (selected.kind === "delete") {
      await deleteUserProfile(selected.user.id);
    } else {
      await changeUserRole(selected.user.id, selected.role);
    }
  } catch {
    actionFailed.value = true;
    return;
  } finally {
    actionPending.value = false;
  }
  if (!active) {
    return;
  }
  action.value = null;
  completedAction.value = selected.kind;
  actionRefreshKey = appliedQueryKey.value;
  invalidatePendingPages();
  actionFocusPending = true;
  void nextTick(restoreActionFocus);
  await loadAppliedPage();
}

onBeforeRouteLeave((to) => trackNavigation(to));
const stopBeforeNavigation = router.beforeEach((to, from) => {
  if (to.matched.at(-1) === from.matched.at(-1) && to.fullPath !== pageReplacement?.fullPath) {
    trackNavigation(to);
  }
});
const stopAfterNavigation = router.afterEach((to, from, failure) => {
  if (!isNavigationFailure(failure, NavigationFailureType.cancelled)) {
    resumeAfterNavigation(to, from);
  }
});
const stopNavigationErrors = router.onError((_, to, from) => resumeAfterNavigation(to, from));

watch(
  () => route.fullPath,
  (fullPath) => {
    if (fullPath === pageReplacement?.fullPath && filtersChanged.value) {
      return;
    }
    cancelTextTimer();
    draft.value = applied.value.filters;
  },
);
watch(appliedQueryKey, loadAppliedPage, { immediate: true });
watch(filtersChanged, applyPageCorrection);
onScopeDispose(() => {
  active = false;
  cancelTextTimer();
  stopBeforeNavigation();
  stopAfterNavigation();
  stopNavigationErrors();
});
</script>

<template>
  <section class="users">
    <h1 ref="heading" tabindex="-1">Пользователи</h1>
    <UsersFilters
      :filters="draft"
      :can-reset="canReset"
      @text-change="changeText"
      @roles-change="changeRoles"
      @reset="resetFilters"
    />

    <div
      v-if="loading || (!error && pageOutOfRange)"
      role="status"
      aria-label="Загружаем пользователей"
      class="users__list"
    >
      <div v-for="row in 6" :key="row" class="users__skeleton" aria-hidden="true">
        <span class="users__skeleton-avatar" />
        <span class="users__skeleton-text" />
      </div>
    </div>
    <UiCard v-else-if="error" tone="danger">
      <p role="alert">Не удалось загрузить пользователей.</p>
      <div>
        <UiButton size="sm" @click="loadAppliedPage">Повторить</UiButton>
      </div>
    </UiCard>
    <UiEmptyState v-else-if="users.length === 0" text="Никого не нашли">
      <template v-if="canReset" #actions>
        <UiButton size="sm" @click="resetFilters">Сбросить фильтры</UiButton>
      </template>
    </UiEmptyState>
    <table v-else class="users__table" role="table" aria-label="Список пользователей">
      <thead class="users__table-head" role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">ФИО</th>
          <th scope="col" role="columnheader" class="users__email-column">Почта</th>
          <th scope="col" role="columnheader" class="users__role-column">Роль</th>
          <th scope="col" role="columnheader" class="users__actions-column">Действия</th>
        </tr>
      </thead>
      <tbody class="users__table-body" role="rowgroup">
        <UserRow
          v-for="user in users"
          :key="user.id"
          :user="user"
          :is-self="userStore.user?.id === user.id"
          :can-manage="canManageUser(userStore.user, user.id)"
          :requested-role="
            action?.kind === 'role' && action.user.id === user.id ? action.role : undefined
          "
          @delete="openDelete(user)"
          @role-change="openRoleChange(user, $event)"
        />
      </tbody>
    </table>

    <div v-if="!loading && !error && !pageOutOfRange && pagination" class="users__footer">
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
    <p v-if="completedAction" class="users__success" role="status">
      {{ completedAction === "delete" ? "Аккаунт удалён" : "Роль изменена" }}
    </p>
    <UserActionDialog
      v-if="action"
      :action="action"
      :pending="actionPending"
      :failed="actionFailed"
      :can-confirm="canConfirm"
      @cancel="closeAction"
      @confirm="confirmAction"
    />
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

.users__list,
.users__table {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.users__table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
}

.users__table-head th {
  padding: var(--space-3) var(--space-4);
  color: var(--color-text-muted);
  text-align: left;
}

.users__email-column {
  width: 28%;
}

.users__role-column {
  width: 13.5rem;
}

.users__actions-column {
  width: 11rem;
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

.users__success {
  color: var(--color-success);
}

@media (max-width: 48rem) {
  .users__table {
    display: block;
    border: 0;
    background: transparent;
    box-shadow: none;
  }

  .users__table-head {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .users__table-body {
    display: grid;
    gap: var(--space-3);
  }
}
</style>
