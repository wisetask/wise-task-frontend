<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from "vue-router";

defineProps<{ to: RouteLocationRaw }>();
</script>

<template>
  <RouterLink class="ui-back-link" :to="to">
    <svg class="ui-back-link__arrow" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 6 L9 12 L15 18" />
    </svg>
    <slot />
  </RouterLink>
</template>

<style scoped src="./UiBackLink.css"></style>
