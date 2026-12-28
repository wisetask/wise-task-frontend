<script setup lang="ts">
import { RouterLink } from "vue-router";
import { UiEmptyState } from "@/shared/ui";

defineProps<{ text: string }>();
</script>

<template>
  <UiEmptyState class="solutions-empty" :text="text">
    <template #art>
      <svg class="solutions-empty__art" viewBox="0 0 140 70" aria-hidden="true">
        <path d="M16 46 L52 22 L88 46" />
        <path class="solutions-empty__gap" d="M88 46 L124 22" />
        <circle cx="16" cy="46" r="8" />
        <circle cx="52" cy="22" r="8" />
        <circle cx="88" cy="46" r="8" />
        <circle class="solutions-empty__goal" cx="124" cy="22" r="8" />
      </svg>
    </template>
    <template #actions>
      <RouterLink class="solutions-empty__link" :to="{ name: 'tasks' }">К задачам</RouterLink>
    </template>
  </UiEmptyState>
</template>

<style scoped src="./SolutionsEmpty.css"></style>
