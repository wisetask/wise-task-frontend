<script setup lang="ts">
import type { DomainId } from "@/shared/config/domains";

defineProps<{ domainId: DomainId }>();
</script>

<template>
  <svg v-if="domainId === 'comb'" class="domain-logo" viewBox="0 0 28 28" aria-hidden="true">
    <circle class="domain-logo__ring domain-logo__ring--left" cx="11" cy="14" r="7" />
    <circle class="domain-logo__ring domain-logo__ring--right" cx="17" cy="14" r="7" />
    <circle class="domain-logo__dot" cx="14" cy="14" r="2.2" />
  </svg>

  <svg v-else class="domain-logo" viewBox="0 0 28 28" aria-hidden="true">
    <path class="domain-logo__edges" d="M14 6 L6 22 L22 22 Z" />
    <circle class="domain-logo__vertex domain-logo__vertex--top" cx="14" cy="6" r="4" />
    <circle class="domain-logo__vertex domain-logo__vertex--left" cx="6" cy="22" r="4" />
    <circle class="domain-logo__vertex domain-logo__vertex--right" cx="22" cy="22" r="4" />
  </svg>
</template>

<style scoped>
.domain-logo {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  overflow: visible;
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

:global(.app-header__logo:hover) .domain-logo__edges,
.domain-logo:hover .domain-logo__edges {
  animation: domain-logo-draw-edges 700ms var(--ease-out);
}

:global(.app-header__logo:hover) .domain-logo__vertex,
.domain-logo:hover .domain-logo__vertex {
  animation: domain-logo-pop 520ms var(--ease-spring) both;
}

:global(.app-header__logo:hover) .domain-logo__vertex--left,
.domain-logo:hover .domain-logo__vertex--left {
  animation-delay: 90ms;
}

:global(.app-header__logo:hover) .domain-logo__vertex--right,
.domain-logo:hover .domain-logo__vertex--right {
  animation-delay: 180ms;
}

.domain-logo__ring {
  fill: none;
  stroke-width: 2.2;
  stroke-dasharray: 45;
  stroke-dashoffset: 0;
  transform-box: fill-box;
  transform-origin: center;
}

.domain-logo__ring--left {
  stroke: var(--color-accent);
  transform: rotate(-90deg);
}

.domain-logo__ring--right {
  stroke: var(--graph-green-stroke);
  transform: rotate(90deg);
}

.domain-logo__dot {
  fill: var(--color-text);
  transform-box: fill-box;
  transform-origin: center;
}

:global(.app-header__logo:hover) .domain-logo__ring,
.domain-logo:hover .domain-logo__ring {
  animation: domain-logo-draw-ring 680ms var(--ease-out) both;
}

:global(.app-header__logo:hover) .domain-logo__ring--right,
.domain-logo:hover .domain-logo__ring--right {
  animation-delay: 110ms;
}

:global(.app-header__logo:hover) .domain-logo__dot,
.domain-logo:hover .domain-logo__dot {
  animation: domain-logo-pop 520ms var(--ease-spring) 180ms both;
}

@keyframes domain-logo-draw-edges {
  from {
    stroke-dashoffset: 60;
  }
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes domain-logo-draw-ring {
  from {
    stroke-dashoffset: 45;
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
</style>
