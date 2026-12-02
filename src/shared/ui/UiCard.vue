<script setup lang="ts">
import { useId } from "vue";

withDefaults(
  defineProps<{
    title?: string;
    lead?: string;
    size?: "md" | "lg";
    tone?: "default" | "danger";
  }>(),
  {
    title: "",
    lead: "",
    size: "md",
    tone: "default",
  },
);

const titleId = useId();
</script>

<template>
  <section
    class="ui-card"
    :class="['ui-card--' + size, 'ui-card--' + tone]"
    :aria-labelledby="title !== '' ? titleId : undefined"
  >
    <header v-if="title !== ''" class="ui-card__head">
      <div class="ui-card__title-row">
        <h2 :id="titleId" class="ui-card__title">{{ title }}</h2>
        <slot name="actions" />
      </div>
      <p v-if="lead !== ''" class="ui-card__lead">{{ lead }}</p>
    </header>
    <slot />
  </section>
</template>

<style scoped>
:where(.ui-card) {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

:where(.ui-card--lg) {
  gap: var(--space-4);
  padding: var(--space-5) var(--space-6);
  border-radius: var(--radius-xl);
}

:where(.ui-card--danger) {
  border-color: color-mix(in srgb, var(--color-danger) 30%, var(--color-border));
}

:where(.ui-card__head) {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

:where(.ui-card__title-row) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
}

:where(.ui-card__title) {
  margin: 0;
  font-size: var(--font-size-md);
}

:where(.ui-card--lg .ui-card__title) {
  font-size: var(--font-size-xl);
  font-weight: 800;
}

:where(.ui-card--danger .ui-card__title) {
  color: var(--color-danger);
}

:where(.ui-card__lead) {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-md);
}
</style>
