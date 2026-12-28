<script setup lang="ts">
withDefaults(defineProps<{ tag?: "div" | "ul" }>(), { tag: "div" });
</script>

<template>
  <component :is="tag" class="ui-scroll-row">
    <slot />
  </component>
</template>

<style scoped>
:where(.ui-scroll-row) {
  display: flex;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: 4px 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  list-style: none;
  scrollbar-width: thin;
}

:where(.ui-scroll-row > *) {
  flex-shrink: 0;
}

@media (pointer: coarse) {
  :where(.ui-scroll-row) {
    scrollbar-width: none;
  }
}
</style>
