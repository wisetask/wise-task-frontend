<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import { UiButton } from "@/shared/ui";

const route = useRoute();
const router = useRouter();
</script>

<template>
  <main class="not-found">
    <svg class="not-found__graph" viewBox="0 0 200 110" aria-hidden="true">
      <path class="not-found__edge" d="M30 70 L80 30 L130 70 Z" />
      <circle class="not-found__vertex" cx="30" cy="70" r="11" />
      <circle class="not-found__vertex" cx="80" cy="30" r="11" />
      <circle class="not-found__vertex" cx="130" cy="70" r="11" />
      <circle class="not-found__vertex not-found__vertex--lost" cx="178" cy="34" r="11" />
    </svg>
    <h1 class="not-found__title">Страница не найдена</h1>
    <p class="not-found__text">
      По адресу <code>{{ route.path }}</code> ничего нет. Похоже, ссылка устарела или в ней
      опечатка.
    </p>
    <div class="not-found__actions">
      <UiButton variant="primary" @click="router.push('/tasks')">К задачам</UiButton>
      <UiButton @click="router.push('/sandbox')">В песочницу</UiButton>
    </div>
  </main>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  min-height: 100%;
  padding: var(--space-6);
  text-align: center;
}

.not-found__graph {
  width: 200px;
  height: 110px;
}

.not-found__edge {
  fill: none;
  stroke: var(--color-border);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.not-found__vertex {
  fill: var(--color-surface);
  stroke: var(--color-text-muted);
  stroke-width: 2.5;
}

.not-found__vertex--lost {
  stroke: var(--color-accent);
  stroke-dasharray: 4 4;
  animation: not-found-drift 3.2s ease-in-out infinite;
}

.not-found__title {
  margin: 0;
  font-size: var(--font-size-xl);
}

.not-found__text {
  max-width: 46ch;
  margin: 0;
  color: var(--color-text-muted);
}

.not-found__text code {
  overflow-wrap: anywhere;
}

.not-found__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
}

@keyframes not-found-drift {
  50% {
    transform: translate(-3px, 4px);
  }
}
</style>
