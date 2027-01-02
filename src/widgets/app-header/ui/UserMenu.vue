<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import {
  navLayoutMode,
  setNavLayoutMode,
  visibleSystemSections,
  type HeaderUser,
} from "../lib/sections";
import { roleTitle } from "@/entities/user";

const props = withDefaults(
  defineProps<{
    user: HeaderUser;
    placement?: "bottom-right" | "top-left";
  }>(),
  { placement: "bottom-right" },
);

const emit = defineEmits<{ close: []; signOut: [] }>();

const fullName = computed(() => (props.user.firstName + " " + props.user.lastName).trim());

const systemSections = computed(() => visibleSystemSections(props.user.role));
</script>

<template>
  <div class="user-menu" :class="`user-menu--${placement}`" role="menu">
    <div class="user-menu__head">
      <div class="user-menu__name">{{ fullName }}</div>
      <div class="user-menu__email">{{ user.email }}</div>
      <span class="user-menu__role">{{ roleTitle(user.role) }}</span>
    </div>

    <div class="user-menu__divider" />

    <RouterLink to="/profile" class="user-menu__item" role="menuitem" @click="emit('close')">
      Профиль
    </RouterLink>

    <template v-if="systemSections.length > 0">
      <div class="user-menu__divider" />
      <div class="user-menu__section-label">Администрирование</div>
      <RouterLink
        v-for="item in systemSections"
        :key="item.to"
        :to="item.to"
        class="user-menu__item"
        role="menuitem"
        @click="emit('close')"
      >
        {{ item.title }}
      </RouterLink>
    </template>

    <div class="user-menu__divider" />
    <div class="user-menu__section-label">Вид навигации</div>
    <div class="user-menu__mode-switch">
      <button
        type="button"
        class="user-menu__mode-btn"
        :class="{ 'user-menu__mode-btn--active': navLayoutMode === 'sidebar' }"
        @click="setNavLayoutMode('sidebar')"
      >
        Сайдбар
      </button>
      <button
        type="button"
        class="user-menu__mode-btn"
        :class="{ 'user-menu__mode-btn--active': navLayoutMode === 'topbar' }"
        @click="setNavLayoutMode('topbar')"
      >
        Сверху
      </button>
    </div>

    <div class="user-menu__divider" />

    <button
      type="button"
      class="user-menu__item user-menu__item--danger"
      role="menuitem"
      @click="emit('signOut')"
    >
      Выйти
    </button>
  </div>
</template>

<style scoped>
.user-menu {
  position: absolute;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 224px;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
}

.user-menu--bottom-right {
  top: calc(100% + var(--space-2));
  right: 0;
}

.user-menu--top-left {
  bottom: calc(100% + var(--space-2));
  left: 0;
  width: 100%;
}

.user-menu__head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-2) var(--space-3);
}

.user-menu__name {
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.user-menu__email {
  color: var(--color-text-muted);
  font-size: 12px;
  word-break: break-all;
}

.user-menu__role {
  align-self: flex-start;
  margin-top: var(--space-1);
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: 700;
}

.user-menu__section-label {
  padding: var(--space-1) var(--space-3) 2px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.user-menu__mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 2px var(--space-2);
}

.user-menu__mode-btn {
  height: 28px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm, 6px);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.user-menu__mode-btn--active {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-weight: 700;
}

.user-menu__divider {
  height: 1px;
  margin: var(--space-1) 0;
  background: var(--color-border);
}

.user-menu__item {
  display: flex;
  align-items: center;
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
}

.user-menu__item:hover {
  background: var(--color-surface-hover);
}

.user-menu__item--danger {
  color: var(--graph-red-stroke, #ef4444);
}
</style>
