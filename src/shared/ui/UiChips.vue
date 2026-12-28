<script setup lang="ts">
import { staggerDelay } from "@/shared/lib/stagger";
import UiScrollRow from "./UiScrollRow.vue";

defineProps<{ options: string[]; active: string; label: string; row?: boolean }>();
const emit = defineEmits<{ pick: [option: string] }>();
</script>

<template>
  <UiScrollRow :class="{ 'ui-chips--wrap': !row }" role="group" :aria-label="label">
    <button
      v-for="(option, index) in options"
      :key="option"
      type="button"
      class="ui-chips__chip"
      :class="{ 'ui-chips__chip--active': active === option }"
      :aria-pressed="active === option"
      :style="{ animationDelay: staggerDelay(index, 35) }"
      @click="emit('pick', option)"
    >
      <svg v-if="active === option" class="ui-chips__check" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
      </svg>
      {{ option }}
    </button>
  </UiScrollRow>
</template>

<style scoped>
.ui-chips--wrap {
  flex-wrap: wrap;
}

.ui-chips__chip:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.ui-chips__chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  cursor: pointer;
  animation: ui-chips-in 360ms var(--ease-spring) backwards;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    background-color var(--duration) var(--ease-out),
    transform var(--duration) var(--ease-spring);
}

.ui-chips__chip:hover {
  border-color: var(--color-accent);
  color: var(--color-text);
  transform: translateY(-2px);
}

.ui-chips__chip:active {
  transform: scale(0.94);
}

.ui-chips__chip--active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.ui-chips__chip--active:hover {
  color: var(--color-on-accent);
}

.ui-chips__check {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 16;
  animation: ui-chips-check 320ms var(--ease-out) both;
}

@keyframes ui-chips-in {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
}

@keyframes ui-chips-check {
  from {
    stroke-dashoffset: 16;
  }
  to {
    stroke-dashoffset: 0;
  }
}

@media (pointer: coarse) {
  .ui-chips__chip {
    min-height: 36px;
  }
}
</style>
