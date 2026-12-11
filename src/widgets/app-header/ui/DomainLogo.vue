<script setup lang="ts">
import type { DomainId } from "@/shared/config/domains";

withDefaults(
  defineProps<{
    domainId: DomainId;
    showText?: boolean;
  }>(),
  {
    showText: true,
  },
);
</script>

<template>
  <span class="domain-logo">
    <svg
      v-if="domainId === 'comb'"
      class="domain-logo__icon"
      viewBox="0 0 28 28"
      aria-hidden="true"
    >
      <rect class="domain-logo__dice" x="4.5" y="4.5" width="19" height="19" rx="5" />
      <circle class="domain-logo__pip domain-logo__pip--1" cx="9.8" cy="9.8" r="2.1" />
      <circle class="domain-logo__pip domain-logo__pip--2" cx="14" cy="14" r="2.1" />
      <circle class="domain-logo__pip domain-logo__pip--3" cx="18.2" cy="18.2" r="2.1" />
    </svg>

    <svg v-else class="domain-logo__icon" viewBox="0 0 28 28" aria-hidden="true">
      <path class="domain-logo__edges" d="M14 6 L6 22 L22 22 Z" />
      <circle class="domain-logo__vertex domain-logo__vertex--top" cx="14" cy="6" r="4" />
      <circle class="domain-logo__vertex domain-logo__vertex--left" cx="6" cy="22" r="4" />
      <circle class="domain-logo__vertex domain-logo__vertex--right" cx="22" cy="22" r="4" />
    </svg>

    <span v-if="showText" class="domain-logo__text">WiseTask</span>
  </span>
</template>

<style scoped>
.domain-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  color: inherit;
  font: inherit;
  -webkit-user-select: none;
  user-select: none;
}

.domain-logo__icon {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  overflow: visible;
}

.domain-logo__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.domain-logo__edges {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 2.2;
  stroke-linejoin: round;
  stroke-dasharray: 60;
  stroke-dashoffset: 0;
}

.domain-logo__vertex {
  transform-box: fill-box;
  transform-origin: center;
}

.domain-logo__vertex--top {
  fill: var(--color-accent);
}

.domain-logo__vertex--left {
  fill: var(--graph-green-stroke);
}

.domain-logo__vertex--right {
  fill: var(--graph-red-stroke);
}

.domain-logo:hover .domain-logo__edges {
  animation: domain-logo-draw-edges 700ms var(--ease-out);
}

.domain-logo:hover .domain-logo__vertex {
  animation: domain-logo-pop 520ms var(--ease-spring) both;
}

.domain-logo:hover .domain-logo__vertex--left {
  animation-delay: 90ms;
}

.domain-logo:hover .domain-logo__vertex--right {
  animation-delay: 180ms;
}

.domain-logo__dice {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 2.2;
  transform-box: fill-box;
  transform-origin: center;
}

.domain-logo__pip {
  transform-box: fill-box;
  transform-origin: center;
}

.domain-logo__pip--1 {
  fill: var(--color-accent);
}

.domain-logo__pip--2 {
  fill: var(--graph-green-stroke);
}

.domain-logo__pip--3 {
  fill: var(--graph-red-stroke);
}

.domain-logo:hover .domain-logo__dice {
  animation: domain-logo-dice-spin 720ms var(--ease-spring) both;
}

.domain-logo:hover .domain-logo__pip {
  animation: domain-logo-pip-appear 420ms var(--ease-spring) both;
}

.domain-logo:hover .domain-logo__pip--1 {
  animation-delay: 140ms;
}

.domain-logo:hover .domain-logo__pip--2 {
  animation-delay: 230ms;
}

.domain-logo:hover .domain-logo__pip--3 {
  animation-delay: 320ms;
}

@keyframes domain-logo-draw-edges {
  from {
    stroke-dashoffset: 60;
  }
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes domain-logo-pop {
  0% {
    transform: scale(1);
  }
  45% {
    transform: scale(1.45);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes domain-logo-dice-spin {
  0% {
    transform: rotate(0deg) scale(1);
  }
  45% {
    transform: rotate(210deg) scale(1.08);
  }
  100% {
    transform: rotate(360deg) scale(1);
  }
}

@keyframes domain-logo-pip-appear {
  0% {
    opacity: 0;
    transform: scale(0);
  }
  65% {
    opacity: 1;
    transform: scale(1.35);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
