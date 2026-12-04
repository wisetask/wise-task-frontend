<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<template>
  <div class="ui-empty">
    <slot name="art" />
    <p class="ui-empty__text">{{ text }}</p>
    <div v-if="$slots.actions" class="ui-empty__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
:where(.ui-empty) {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-6) var(--space-4);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  text-align: center;
}

:where(.ui-empty__text) {
  margin: 0;
  color: var(--color-text-muted);
}

:where(.ui-empty__actions) {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
}
</style>
