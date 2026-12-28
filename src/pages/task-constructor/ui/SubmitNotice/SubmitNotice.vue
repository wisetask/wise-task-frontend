<script setup lang="ts">
import { UiButton } from "@/shared/ui";

defineProps<{
  problems: string[];
  problemsTitle: string;
  needsSignIn: boolean;
  errorMessage: string;
}>();
</script>

<template>
  <div
    v-if="problems.length > 0"
    class="constructor__notice constructor__notice--error"
    role="alert"
  >
    <span>{{ problemsTitle }}</span>
    <ul class="constructor__notice-list">
      <li v-for="problem in problems" :key="problem">{{ problem }}</li>
    </ul>
  </div>
  <p v-else-if="needsSignIn" class="constructor__notice constructor__notice--error" role="alert">
    Создавать задачи можно только после входа. Черновик сохранится.
    <UiButton size="sm" :to="{ name: 'sign-in', query: { redirect: '/constructor' } }"
      >Войти</UiButton
    >
  </p>
  <p
    v-else-if="errorMessage !== ''"
    class="constructor__notice constructor__notice--error"
    role="alert"
  >
    {{ errorMessage }}
  </p>
</template>

<style scoped src="./SubmitNotice.css"></style>
