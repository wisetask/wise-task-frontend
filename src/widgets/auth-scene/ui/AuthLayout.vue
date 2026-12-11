<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import {
  DEFAULT_DOMAIN_ID,
  getDomainById,
  getSavedDomainId,
  saveLastDomain,
  type DomainId,
} from "@/shared/config/domains";
import { DomainLogo } from "@/widgets/app-header/";
import AuthScene from "./AuthScene.vue";
import CombAuthScene from "./CombAuthScene.vue";

const props = withDefaults(
  defineProps<{
    title: string;
    subtitle: string;
    progress?: number;
    state?: "idle" | "error" | "success";
    domain?: DomainId;
  }>(),
  {
    progress: 0,
    state: "idle",
    domain: undefined,
  },
);

interface Feature {
  text: string;
  icon: "draw" | "formula" | "check" | "steps" | "protocol";
}

interface DomainAuthContent {
  tagline: string;
  features: Feature[];
}

const DOMAIN_AUTH_CONTENT: Record<DomainId, DomainAuthContent> = {
  graphs: {
    tagline: "Задачи по теории графов прямо в браузере.",
    features: [
      { text: "Рисуете граф мышкой: вершины, рёбра, веса и цвета", icon: "draw" },
      { text: "Решение проверяется сразу, без ожидания преподавателя", icon: "check" },
      { text: "Обходы, Дейкстра и остов — по шагам, с пояснениями", icon: "steps" },
    ],
  },
  comb: {
    tagline: "Задачи по комбинаторике прямо в браузере.",
    features: [
      { text: "Конструктор формул: сочетания, размещения и факториалы", icon: "formula" },
      { text: "Мгновенная AST-проверка и перебор на пространстве исходов", icon: "check" },
      { text: "Журнал попыток с разбором ошибок на конкретных примерах", icon: "protocol" },
    ],
  },
};

const route = useRoute();

function resolveDomain(): DomainId {
  if (props.domain) return props.domain;

  const redirect = route.query.redirect ?? route.query.from;
  if (typeof redirect === "string" && redirect.startsWith("/")) {
    if (redirect.startsWith("/comb")) return "comb";
    if (redirect.startsWith("/graphs")) return "graphs";
  }

  if (route.meta.domain) {
    return route.meta.domain;
  }

  return getSavedDomainId() ?? DEFAULT_DOMAIN_ID;
}

const activeDomainId = ref<DomainId>(resolveDomain());

watch(
  () => [props.domain, route.path, route.query.redirect],
  () => {
    activeDomainId.value = resolveDomain();
  },
);

const activeDomain = computed(() => getDomainById(activeDomainId.value));
const domainContent = computed(() => DOMAIN_AUTH_CONTENT[activeDomainId.value]);
const sceneComponent = computed(() =>
  activeDomainId.value === "comb" ? CombAuthScene : AuthScene,
);

function toggleDomain() {
  const next: DomainId = activeDomainId.value === "graphs" ? "comb" : "graphs";
  activeDomainId.value = next;
  saveLastDomain(next);
}
</script>

<template>
  <main class="auth-layout" :data-domain="activeDomainId">
    <component
      :is="sceneComponent"
      class="auth-layout__scene"
      :progress="progress"
      :state="state"
    />

    <RouterLink class="auth-layout__home" :to="activeDomain.defaultPath">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14.5 6 L8.5 12 L14.5 18" />
      </svg>
      На главную
    </RouterLink>

    <div class="auth-layout__content">
      <aside class="auth-layout__brand">
        <div class="auth-layout__brand-top">
          <p class="auth-layout__logo">
            <DomainLogo :domain-id="activeDomainId" />
          </p>

          <button
            type="button"
            class="auth-layout__domain-pill"
            :title="`Переключить модуль (сейчас: ${activeDomain.title})`"
            @click="toggleDomain"
          >
            {{ activeDomain.badge }}
          </button>
        </div>

        <p class="auth-layout__tagline">{{ domainContent.tagline }}</p>

        <ul class="auth-layout__features">
          <li
            v-for="feature in domainContent.features"
            :key="activeDomainId + '-' + feature.icon"
            class="auth-layout__feature"
          >
            <span class="auth-layout__feature-icon" aria-hidden="true">
              <svg v-if="feature.icon === 'draw'" viewBox="0 0 24 24">
                <circle cx="6" cy="17" r="2.5" />
                <circle cx="17" cy="7" r="2.5" />
                <path d="M8 15.5 L15 8.5" />
              </svg>
              <svg v-else-if="feature.icon === 'formula'" viewBox="0 0 24 24">
                <path d="M18 5 H7 L13 12 L7 19 H18" />
              </svg>
              <svg v-else-if="feature.icon === 'check'" viewBox="0 0 24 24">
                <path d="M5 12.5 L10 17 L19 7" />
              </svg>
              <svg v-else-if="feature.icon === 'protocol'" viewBox="0 0 24 24">
                <rect x="4" y="4" width="16" height="16" rx="3" />
                <path d="M8 9 H16 M8 12 H14 M8 15 H11" />
              </svg>
              <svg v-else viewBox="0 0 24 24">
                <path d="M5 19 H9 V14 H14 V9 H19 V5" />
              </svg>
            </span>
            {{ feature.text }}
          </li>
        </ul>
      </aside>

      <section class="auth-layout__card">
        <header class="auth-layout__header">
          <h1 class="auth-layout__title">{{ title }}</h1>
          <p class="auth-layout__subtitle">{{ subtitle }}</p>
        </header>
        <slot />
        <footer class="auth-layout__footer">
          <slot name="footer" />
        </footer>
      </section>
    </div>
  </main>
</template>

<style scoped>
.auth-layout {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: var(--color-page);
  color: var(--color-text);
}

.auth-layout .auth-layout__scene {
  position: absolute;
  inset: 0;
}

.auth-layout__home {
  position: absolute;
  top: var(--space-4);
  left: var(--space-4);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3) var(--space-2) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-surface) 85%, transparent);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.auth-layout__home:hover {
  background: var(--color-surface-hover);
  transform: translateX(-2px);
}

.auth-layout__home:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.auth-layout__home svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.auth-layout__content {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  min-height: 100vh;
  padding: calc(var(--space-6) + 40px) clamp(24px, 7vw, 120px) var(--space-6);
  pointer-events: none;
}

.auth-layout__brand,
.auth-layout__card {
  border: 1px solid var(--color-border);
  background: color-mix(in srgb, var(--color-surface) 78%, transparent);
  backdrop-filter: blur(14px);
  pointer-events: auto;
}

.auth-layout__brand {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  align-self: flex-start;
  max-width: 400px;
  padding: var(--space-5);
  border-radius: var(--radius-xl);
  animation: auth-layout-rise 600ms var(--ease-out) both;
}

.auth-layout__brand-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.auth-layout__logo {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: 800;
}

.auth-layout__domain-pill {
  padding: 3px 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.auth-layout__domain-pill:hover {
  border-color: var(--color-accent);
}

.auth-layout__domain-pill:active {
  transform: scale(0.95);
}

.auth-layout__tagline {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 600;
}

.auth-layout__features {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.auth-layout__feature {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  animation: auth-layout-rise 500ms var(--ease-out) both;
}

.auth-layout__feature:nth-child(1) {
  animation-delay: 150ms;
}

.auth-layout__feature:nth-child(2) {
  animation-delay: 230ms;
}

.auth-layout__feature:nth-child(3) {
  animation-delay: 310ms;
}

.auth-layout__feature-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.auth-layout__feature-icon svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.auth-layout__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 100%;
  max-width: 420px;
  padding: var(--space-6);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-popover);
  animation: auth-layout-card 600ms var(--ease-out) both;
}

.auth-layout__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.auth-layout__title {
  margin: 0;
  font-size: 28px;
  font-weight: 800;
}

.auth-layout__subtitle {
  margin: 0;
  color: var(--color-text-muted);
}

.auth-layout__card :deep(.auth-form > *) {
  animation: auth-layout-rise 480ms var(--ease-out) both;
}

.auth-layout__card :deep(.auth-form > *:nth-child(1)) {
  animation-delay: 120ms;
}

.auth-layout__card :deep(.auth-form > *:nth-child(2)) {
  animation-delay: 180ms;
}

.auth-layout__card :deep(.auth-form > *:nth-child(3)) {
  animation-delay: 240ms;
}

.auth-layout__card :deep(.auth-form > *:nth-child(4)) {
  animation-delay: 300ms;
}

.auth-layout__card :deep(.auth-form > *:nth-child(5)) {
  animation-delay: 360ms;
}

.auth-layout__card :deep(.auth-form > *:nth-child(n + 6)) {
  animation-delay: 420ms;
}

.auth-layout__footer {
  color: var(--color-text-muted);
}

.auth-layout__footer :deep(a) {
  color: var(--color-accent);
  font-weight: 600;
  text-decoration: none;
  background: linear-gradient(currentColor, currentColor) left bottom / 0 2px no-repeat;
  transition: background-size var(--duration) var(--ease-out);
}

.auth-layout__footer :deep(a:hover) {
  background-size: 100% 2px;
}

@keyframes auth-layout-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

@keyframes auth-layout-card {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.98);
  }
}

@media (max-width: 900px) {
  .auth-layout__content {
    flex-direction: column;
    justify-content: center;
    padding: var(--space-5) var(--space-4);
  }

  .auth-layout__brand {
    align-self: stretch;
    max-width: none;
  }

  .auth-layout__features {
    display: none;
  }

  .auth-layout__card {
    max-width: none;
  }
}
</style>
