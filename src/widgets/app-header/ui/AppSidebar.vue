<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { BackdropToggle, MotionToggle } from "@/features/motion-switch";
import { ThemeToggle } from "@/features/theme-switch";
import { userInitials } from "@/entities/user";
import { detectDomainFromPath } from "@/shared/config/domains";
import { UiButton, UiIcon } from "@/shared/ui";
import { isSectionActive, visibleSections, type HeaderUser } from "../lib/sections";
import DomainLogo from "./DomainLogo.vue";
import DomainSwitcher from "./DomainSwitcher.vue";
import UserMenu from "./UserMenu.vue";

const props = defineProps<{ user: HeaderUser | null }>();
const emit = defineEmits<{ signOut: [] }>();

const COLLAPSED_KEY = "wt:sidebar-collapsed";

const route = useRoute();
const router = useRouter();

const isCollapsed = ref(localStorage.getItem(COLLAPSED_KEY) === "1");
const isMobileOpen = ref(false);
const compactMode = computed(() => isCollapsed.value && !isMobileOpen.value);
const isMenuOpen = ref(false);
const userArea = ref<HTMLElement | null>(null);
const avatarButton = ref<HTMLButtonElement | null>(null);

const activeDomain = computed(() => detectDomainFromPath(route.path));
const sections = computed(() =>
  visibleSections(props.user === null ? null : props.user.role, route.path),
);

const initials = computed(() =>
  props.user === null
    ? ""
    : userInitials(props.user.firstName, props.user.lastName, props.user.email),
);

const displayName = computed(() =>
  props.user === null ? "" : (props.user.firstName + " " + props.user.lastName).trim(),
);

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value;
  try {
    localStorage.setItem(COLLAPSED_KEY, isCollapsed.value ? "1" : "0");
  } catch {
    // ignore
  }
}

function closeMenu() {
  isMenuOpen.value = false;
}

function onSignOut() {
  closeMenu();
  emit("signOut");
}

function onWindowPointerDown(event: PointerEvent) {
  if (!isMenuOpen.value || userArea.value === null) {
    return;
  }
  if (event.target instanceof Node && userArea.value.contains(event.target)) {
    return;
  }
  closeMenu();
}

function onWindowKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    if (isMenuOpen.value) {
      event.stopPropagation();
      closeMenu();
      avatarButton.value?.focus();
    } else if (isMobileOpen.value) {
      isMobileOpen.value = false;
    }
  }
}

watch(
  () => route.path,
  () => {
    isMobileOpen.value = false;
  },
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
  <button
    type="button"
    class="sidebar-mobile-trigger"
    aria-label="Открыть меню"
    @click="isMobileOpen = true"
  >
    <UiIcon name="menu" :size="20" />
  </button>

  <div
    v-if="isMobileOpen"
    class="sidebar-backdrop"
    aria-hidden="true"
    @click="isMobileOpen = false"
  />

  <aside
    class="app-sidebar"
    :class="{
      'app-sidebar--collapsed': compactMode,
      'app-sidebar--mobile-open': isMobileOpen,
    }"
    aria-label="Боковая навигация"
  >
    <div class="app-sidebar__head">
      <RouterLink
        :to="activeDomain.defaultPath"
        class="app-sidebar__logo"
        :title="compactMode ? 'WiseTask' : undefined"
      >
        <DomainLogo :domain-id="activeDomain.id" />
        <span v-if="!compactMode" class="app-sidebar__logo-text">WiseTask</span>
      </RouterLink>

      <button
        v-if="isMobileOpen"
        type="button"
        class="app-sidebar__mobile-close"
        aria-label="Закрыть меню"
        @click="isMobileOpen = false"
      >
        <UiIcon name="close" :size="18" />
      </button>
    </div>

    <div class="app-sidebar__domain" :class="{ 'app-sidebar__domain--collapsed': compactMode }">
      <DomainSwitcher :compact="compactMode" :full-width="!compactMode" />
    </div>

    <nav class="app-sidebar__nav" aria-label="Разделы модуля">
      <RouterLink
        v-for="section in sections"
        :key="section.to"
        :to="section.to"
        class="app-sidebar__link"
        :class="{ 'app-sidebar__link--active': isSectionActive(route.path, section.to) }"
        :title="compactMode ? section.title : undefined"
      >
        <UiIcon :name="section.icon" :size="18" class="app-sidebar__link-icon" />
        <span v-if="!compactMode" class="app-sidebar__link-text">{{ section.title }}</span>
      </RouterLink>
    </nav>

    <div class="app-sidebar__foot">
      <div class="app-sidebar__toggles">
        <BackdropToggle />
        <MotionToggle />
        <ThemeToggle />
      </div>

      <div ref="userArea" class="app-sidebar__user">
        <UiButton
          v-if="user === null"
          variant="primary"
          class="app-sidebar__signin"
          :title="compactMode ? 'Войти' : undefined"
          @click="router.push('/sign-in')"
        >
          <UiIcon v-if="compactMode" name="user" :size="18" />
          <span v-else>Войти</span>
        </UiButton>

        <template v-else>
          <button
            ref="avatarButton"
            type="button"
            class="app-sidebar__profile-btn"
            aria-haspopup="true"
            :aria-expanded="isMenuOpen"
            :title="compactMode ? displayName : undefined"
            @click="isMenuOpen = !isMenuOpen"
          >
            <span class="app-sidebar__avatar">{{ initials }}</span>
            <span v-if="!compactMode" class="app-sidebar__username">{{ displayName }}</span>
          </button>

          <UserMenu
            v-if="isMenuOpen"
            :user="user"
            placement="top-left"
            @close="closeMenu"
            @sign-out="onSignOut"
          />
        </template>
      </div>

      <button
        type="button"
        class="app-sidebar__collapse-btn"
        :title="compactMode ? 'Развернуть панель' : 'Свернуть панель'"
        :aria-label="compactMode ? 'Развернуть панель' : 'Свернуть панель'"
        @click="toggleCollapse"
      >
        <UiIcon :name="compactMode ? 'sidebarExpand' : 'sidebarCollapse'" :size="18" />
        <span v-if="!compactMode">Свернуть</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.app-sidebar {
  position: relative;
  z-index: 20;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 236px;
  height: 100%;
  padding: var(--space-3);
  border-right: 1px solid var(--color-border);
  background: var(--color-surface);
  transition: width 200ms var(--ease-out);
}

.app-sidebar--collapsed {
  width: 64px;
  padding: var(--space-3) var(--space-2);
}

.app-sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 36px;
  padding: 0 var(--space-1);
}

.app-sidebar--collapsed .app-sidebar__head {
  justify-content: center;
  padding: 0;
}

.app-sidebar__logo-text {
  user-select: none;
}

.app-sidebar__logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  color: var(--color-text);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.4px;
  text-decoration: none;
}

.app-sidebar__domain {
  margin-top: var(--space-3);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.app-sidebar__domain--collapsed {
  display: flex;
  justify-content: center;
}

.app-sidebar__nav {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  margin-top: var(--space-3);
  overflow-x: hidden;
  overflow-y: auto;
}

.app-sidebar__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--control-height-md);
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.app-sidebar--collapsed .app-sidebar__link {
  justify-content: center;
  padding: 0;
}

.app-sidebar__link:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.app-sidebar__link--active,
.app-sidebar__link--active:hover {
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-weight: 700;
}

.app-sidebar__link-text {
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-sidebar__foot {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}

.app-sidebar__toggles {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}

.app-sidebar--collapsed .app-sidebar__toggles {
  flex-direction: column;
}

.app-sidebar__user {
  position: relative;
}

.app-sidebar__signin {
  width: 100%;
  padding: 0;
}

.app-sidebar__profile-btn {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color var(--duration-fast) var(--ease-out);
}

.app-sidebar--collapsed .app-sidebar__profile-btn {
  justify-content: center;
  width: var(--control-height-md);
  height: var(--control-height-md);
  margin: 0 auto;
  padding: 0;
  border-color: transparent;
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.app-sidebar__profile-btn:hover {
  border-color: var(--color-accent);
}

.app-sidebar__avatar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm, 6px);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 12px;
  font-weight: 800;
}

.app-sidebar--collapsed .app-sidebar__avatar {
  width: auto;
  height: auto;
  background: transparent;
}

.app-sidebar__username {
  overflow: hidden;
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-sidebar__collapse-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  width: 100%;
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.app-sidebar--collapsed .app-sidebar__collapse-btn {
  width: var(--control-height-md);
  height: var(--control-height-md);
  margin: 0 auto;
  padding: 0;
}

.app-sidebar__collapse-btn:hover {
  border-color: var(--color-text-muted);
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.sidebar-mobile-trigger {
  display: none;
}

.sidebar-backdrop {
  display: none;
}

.app-sidebar__mobile-close {
  display: none;
}

@media (max-width: 768px) {
  .sidebar-mobile-trigger {
    position: fixed;
    top: var(--space-3);
    left: var(--space-3);
    z-index: 15;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-text);
    box-shadow: var(--shadow-popover);
    cursor: pointer;
  }

  .sidebar-backdrop {
    position: fixed;
    inset: 0;
    z-index: 19;
    display: block;
    background: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(2px);
  }

  .app-sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    width: 268px;
    padding: var(--space-3);
    transform: translateX(-100%);
    transition: transform 220ms var(--ease-out);
  }

  .app-sidebar--mobile-open {
    transform: translateX(0);
  }

  .app-sidebar__head {
    flex-direction: row;
    justify-content: space-between;
  }

  .app-sidebar__mobile-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .app-sidebar__collapse-btn {
    display: none;
  }
}
</style>
