<script setup lang="ts">
import { computed } from "vue";
import { areBackdropsOn, setBackdropsOn } from "@/shared/lib/backdrops";

const on = computed(() => areBackdropsOn());

const title = computed(() => (on.value ? "Выключить живые фоны" : "Включить живые фоны"));

function onToggle() {
  setBackdropsOn(!on.value);
}
</script>

<template>
  <button
    type="button"
    class="backdrop-toggle"
    :class="{ 'backdrop-toggle--on': on }"
    :title="title"
    :aria-label="title"
    :aria-pressed="on"
    @click="onToggle"
  >
    <svg class="backdrop-toggle__icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path class="backdrop-toggle__graph" d="M7 15 L11 9 L17 13" />
      <circle class="backdrop-toggle__dot" cx="7" cy="15" r="1.6" />
      <circle class="backdrop-toggle__dot" cx="11" cy="9" r="1.6" />
      <circle class="backdrop-toggle__dot" cx="17" cy="13" r="1.6" />
    </svg>
  </button>
</template>

<style scoped>
.backdrop-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--control-height-md);
  height: var(--control-height-md);
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-muted);
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    background-color var(--duration) var(--ease-out),
    color var(--duration) var(--ease-out);
}

.backdrop-toggle:hover {
  background: var(--color-surface-hover);
  transform: translateY(-1px);
}

.backdrop-toggle:active {
  transform: scale(0.94);
}

.backdrop-toggle:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.backdrop-toggle--on {
  color: var(--color-accent);
}

.backdrop-toggle__icon {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.backdrop-toggle__graph {
  stroke-dasharray: 2 2.5;
}

.backdrop-toggle__dot {
  fill: var(--color-surface);
}

.backdrop-toggle--on .backdrop-toggle__graph {
  stroke-dasharray: none;
}

.backdrop-toggle--on .backdrop-toggle__dot {
  fill: currentColor;
}
</style>
