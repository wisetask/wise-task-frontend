<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { BackdropToggle, MotionToggle } from "@/features/motion-switch";
import { ThemeToggle } from "@/features/theme-switch";
import { userInitials } from "@/entities/user";
import { getDomainById, useActiveDomain } from "@/shared/config/domains";
import { UiButton } from "@/shared/ui";
import {
  isSectionActive,
  splitTopbarSections,
  visibleSections,
  type HeaderUser,
} from "../lib/sections";
import DomainSwitcher from "./DomainSwitcher.vue";
import UserMenu from "./UserMenu.vue";
import DomainLogo from "./DomainLogo.vue";

const props = defineProps<{ user: HeaderUser | null }>();
const emit = defineEmits<{ signOut: [] }>();

const route = useRoute();
const router = useRouter();

const isMenuOpen = ref(false);
const isMoreOpen = ref(false);
const userArea = ref<HTMLElement | null>(null);
const moreArea = ref<HTMLElement | null>(null);
const avatarButton = ref<HTMLButtonElement | null>(null);

const activeDomainId = useActiveDomain();
const activeDomain = computed(() => getDomainById(activeDomainId.value));

const allSections = computed(() =>
  visibleSections(props.user === null ? null : props.user.role, activeDomainId.value),
);

const splitNav = computed(() => splitTopbarSections(allSections.value, 4));

const isOverflowActive = computed(() =>
  splitNav.value.overflow.some((s) => isSectionActive(route.path, s.to)),
);

const initials = computed(() =>
  props.user === null
    ? ""
    : userInitials(props.user.firstName, props.user.lastName, props.user.email),
);

function closeMenu() {
  isMenuOpen.value = false;
}

function closeMore() {
  isMoreOpen.value = false;
}

function onSignOut() {
  closeMenu();
  emit("signOut");
}

function onWindowPointerDown(event: PointerEvent) {
  if (!(event.target instanceof Node)) {
    return;
  }
  if (isMenuOpen.value && userArea.value !== null && !userArea.value.contains(event.target)) {
    closeMenu();
  }
  if (isMoreOpen.value && moreArea.value !== null && !moreArea.value.contains(event.target)) {
    closeMore();
  }
}

function onWindowKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    if (isMoreOpen.value) {
      event.stopPropagation();
      closeMore();
    }
    if (isMenuOpen.value) {
      event.stopPropagation();
      closeMenu();
      avatarButton.value?.focus();
    }
  }
}

watch(
  () => route.path,
  () => closeMore(),
);

watch(
  () => props.user,
  (user) => {
    if (user === null) {
      closeMenu();
    }
  },
);

onMounted(() => {
  window.addEventListener("pointerdown", onWindowPointerDown);
  window.addEventListener("keydown", onWindowKeyDown, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onWindowPointerDown);
  window.removeEventListener("keydown", onWindowKeyDown, true);
});
</script>

<template>
  <header class="app-header">
    <div class="app-header__brand">
      <RouterLink :to="activeDomain.defaultPath" class="app-header__logo">
        <DomainLogo :domain-id="activeDomain.id" :show-text="true" />
      </RouterLink>
      <DomainSwitcher />
    </div>

    <div class="app-header__nav-wrap">
      <nav class="app-header__nav" aria-label="Разделы модуля">
        <RouterLink
          v-for="section in splitNav.primary"
          :key="section.to"
          :to="section.to"
          class="app-header__link"
          :class="{ 'app-header__link--active': isSectionActive(route.path, section.to) }"
        >
          {{ section.title }}
        </RouterLink>

        <div v-if="splitNav.overflow.length > 0" ref="moreArea" class="app-header__more">
          <button
            type="button"
            class="app-header__link app-header__more-btn"
            :class="{ 'app-header__link--active': isOverflowActive }"
            aria-haspopup="menu"
            :aria-expanded="isMoreOpen"
            @click="isMoreOpen = !isMoreOpen"
          >
            <span>Ещё</span>
            <span class="app-header__more-arrow">▾</span>
          </button>

          <div v-if="isMoreOpen" class="app-header__more-menu" role="menu">
            <RouterLink
              v-for="section in splitNav.overflow"
              :key="section.to"
              :to="section.to"
              class="app-header__more-item"
              :class="{ 'app-header__more-item--active': isSectionActive(route.path, section.to) }"
              role="menuitem"
              @click="closeMore"
            >
              {{ section.title }}
            </RouterLink>
          </div>
        </div>
      </nav>
    </div>

    <div class="app-header__toggles">
      <BackdropToggle />
      <MotionToggle />
      <ThemeToggle />
    </div>

    <div ref="userArea" class="app-header__user">
      <UiButton v-if="user === null" variant="primary" @click="router.push('/sign-in')">
        Войти
      </UiButton>

      <template v-else>
        <button
          ref="avatarButton"
          type="button"
          class="app-header__avatar"
          aria-haspopup="true"
          :aria-expanded="isMenuOpen"
          aria-label="Меню пользователя"
          @click="isMenuOpen = !isMenuOpen"
        >
          {{ initials }}
        </button>
        <UserMenu v-if="isMenuOpen" :user="user" @close="closeMenu" @sign-out="onSignOut" />
      </template>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: relative;
  z-index: 10;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-4);
  height: var(--header-height);
  padding: 0 var(--space-5);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}

.app-header__brand {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-2);
  margin-right: var(--space-3);
}

.app-header__logo {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-size: var(--font-size-xl);
  font-weight: 800;
  letter-spacing: -0.4px;
  text-decoration: none;
  -webkit-user-select: none;
  user-select: none;
}

.app-header__logo:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 4px;
}

.app-header__nav-wrap {
  display: flex;
  flex: 1;
  min-width: 0;
  margin-right: auto;
}

.app-header__nav {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface-muted);
  overflow-x: auto;
  scrollbar-width: thin;
  -webkit-user-select: none;
  user-select: none;
}

.app-header__link {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.app-header__link:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.app-header__link--active,
.app-header__link--active:hover {
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-weight: 700;
}

.app-header__more {
  position: relative;
}

.app-header__more-arrow {
  font-size: 11px;
  opacity: 0.85;
}

.app-header__more-menu {
  position: absolute;
  top: calc(100% + var(--space-2));
  right: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 180px;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
}

.app-header__more-item {
  display: flex;
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-decoration: none;
}

.app-header__more-item:hover {
  background: var(--color-surface-hover);
}

.app-header__more-item--active {
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-weight: 700;
}

.app-header__toggles {
  display: flex;
  flex-shrink: 0;
  gap: var(--space-2);
}

.app-header__user {
  position: relative;
  flex-shrink: 0;
}

.app-header__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--control-height-md);
  height: var(--control-height-md);
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 800;
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.app-header__avatar:hover {
  border-color: var(--color-accent);
  transform: translateY(-1px);
}

.app-header__avatar:active {
  transform: scale(0.94);
}

.app-header__avatar:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/* Телефон: в одну строку разделы сжимались в узкую полоску. Делим шапку на две строки:
   сверху логотип, переключатели и аватар, снизу разделы на всю ширину с прокруткой вбок.
   Высоту шапки меняем и в общей переменной — по ней отступают фоны страниц и полоска загрузки. */
@media (max-width: 720px) {
  :global(html:root) {
    --header-height: 108px;
  }

  .app-header {
    flex-wrap: wrap;
    align-content: center;
    gap: var(--space-2) var(--space-3);
    height: auto;
    min-height: var(--header-height);
    padding: var(--space-2) var(--space-4);
  }

  .app-header__brand {
    margin-right: auto;
  }

  .app-header__nav-wrap {
    flex-basis: 100%;
    order: 1;
    margin-right: 0;
  }

  .app-header__nav {
    scrollbar-width: none;
  }

  .app-header__nav::-webkit-scrollbar {
    display: none;
  }
}

@media (max-width: 420px) {
  .app-header {
    column-gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
  }

  .app-header__toggles {
    gap: var(--space-1);
  }
}

@media (max-width: 380px) {
  .app-header__logo-text {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
