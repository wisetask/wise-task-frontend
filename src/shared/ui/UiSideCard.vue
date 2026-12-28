<script setup lang="ts">
withDefaults(defineProps<{ title?: string }>(), { title: "" });
</script>

<template>
  <section class="ui-side-card">
    <div v-if="$slots.actions" class="ui-side-card__head">
      <p class="ui-side-card__title">{{ title }}</p>
      <slot name="actions" />
    </div>
    <p v-else-if="title !== ''" class="ui-side-card__title">{{ title }}</p>
    <slot />
  </section>
</template>

<style scoped>
:where(.ui-side-card) {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(
      120% 80% at 100% 0%,
      color-mix(in srgb, var(--color-accent) 9%, transparent),
      transparent 60%
    ),
    var(--color-surface);
  animation: ui-side-card-in 420ms var(--ease-out) backwards;
  transition:
    border-color var(--duration) var(--ease-out),
    transform var(--duration) var(--ease-spring),
    box-shadow var(--duration) var(--ease-out);
}

:where(.ui-side-card:hover) {
  border-color: color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  box-shadow: var(--shadow-card);
  transform: translateY(-2px);
}

:where(.ui-side-card__head) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

:where(.ui-side-card__title) {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

@keyframes ui-side-card-in {
  from {
    opacity: 0;
    transform: translateX(14px);
  }
}
</style>
