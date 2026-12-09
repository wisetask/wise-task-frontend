<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { fullName, roleTitle, userInitials } from "@/entities/user";
import { UiBadge, UiButton, UiEmptyState } from "@/shared/ui";
import { loadErrorText } from "../../lib/loadError";
import { useUserPage } from "../../model/useUserPage";
import UserSolutions from "../UserSolutions/UserSolutions.vue";

const props = defineProps<{ id: string }>();

const {
  profile,
  groups,
  solved,
  totalCount,
  hasMore,
  loading,
  loadingMore,
  error,
  moreError,
  load,
  loadMore,
} = useUserPage(props.id);

const errorText = computed(() => (error.value === null ? "" : loadErrorText(error.value)));
const moreErrorText = computed(() =>
  moreError.value === null ? "" : loadErrorText(moreError.value),
);

load();
</script>

<template>
  <main class="user-page">
    <RouterLink class="user-page__back" :to="{ name: 'users' }">← Все пользователи</RouterLink>

    <UiEmptyState v-if="loading" text="Загружаем пользователя…" />
    <UiEmptyState v-else-if="errorText !== ''" :text="errorText">
      <template #actions>
        <UiButton size="sm" @click="load">Повторить</UiButton>
      </template>
    </UiEmptyState>

    <template v-else-if="profile !== null">
      <header class="user-page__header">
        <span class="user-page__initials" aria-hidden="true">
          {{ userInitials(profile.firstName, profile.lastName, profile.email) }}
        </span>
        <div class="user-page__identity">
          <h1 class="user-page__name">
            {{ fullName(profile.lastName, profile.firstName, profile.patronymic) }}
          </h1>
          <a class="user-page__email" :href="'mailto:' + profile.email">{{ profile.email }}</a>
        </div>
        <UiBadge size="md" tone="neutral">{{ roleTitle(profile.role) }}</UiBadge>
      </header>

      <p class="user-page__summary">
        Задач решено: {{ solved }} из {{ groups.length }}. Всего попыток: {{ totalCount }}.
      </p>

      <UserSolutions
        :groups="groups"
        :has-more="hasMore"
        :loading-more="loadingMore"
        :more-error-text="moreErrorText"
        @more="loadMore"
      />
    </template>
  </main>
</template>

<style scoped src="./UserPage.css"></style>
