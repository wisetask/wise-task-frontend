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

.domain-logo__ring {
  fill: none;
  stroke-width: 2.2;
}

.domain-logo__ring--left {
  stroke: var(--color-accent);
}

.domain-logo__ring--right {
  stroke: var(--graph-green-stroke);
}

.domain-logo__dot {
  fill: var(--color-text);
}
</style>
