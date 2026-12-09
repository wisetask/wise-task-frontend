<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: "accent" | "success" | "neutral";
    size?: "sm" | "md";
  }>(),
  {
    tone: "accent",
    size: "sm",
  },
);
</script>

<template>
  <span class="ui-badge" :class="['ui-badge--' + tone, 'ui-badge--' + size]">
    <slot />
  </span>
</template>

<style scoped>
:where(.ui-badge) {
  display: inline-flex;
  flex: none;
  align-items: center;
  border-radius: 999px;
  -webkit-user-select: none;
  user-select: none;
}

:where(.ui-badge--sm) {
  padding: 1px var(--space-2);
  font-size: 12px;
  font-weight: 600;
}

:where(.ui-badge--md) {
  padding: var(--space-1) var(--space-3);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

:where(.ui-badge--accent) {
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

:where(.ui-badge--success) {
  background: var(--graph-green-fill);
  color: var(--color-success);
}

:where(.ui-badge--neutral) {
  background: var(--color-surface-hover);
  color: var(--color-text);
}
</style>
