<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  getDomainById,
  PLATFORM_DOMAINS,
  setActiveDomain,
  useActiveDomain,
  type PlatformDomain,
} from "@/shared/config/domains";
import { UiIcon } from "@/shared/ui";

const props = withDefaults(
  defineProps<{
    compact?: boolean;
    fullWidth?: boolean;
  }>(),
  {
    compact: false,
    fullWidth: false,
  },
);

const router = useRouter();

const isOpen = ref(false);
const rootEl = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);

const activeDomainId = useActiveDomain();
const activeDomain = computed<PlatformDomain>(() => getDomainById(activeDomainId.value));

const triggerLabel = computed(() =>
  props.compact ? activeDomain.value.badge.slice(0, 1) : activeDomain.value.badge,
);

function close() {
  isOpen.value = false;
}

function selectDomain(domain: PlatformDomain) {
  close();
  if (domain.id === activeDomain.value.id) {
    return;
  }
  setActiveDomain(domain.id);
  router.push(domain.defaultPath);
}

function onWindowPointerDown(event: PointerEvent) {
  if (!isOpen.value || rootEl.value === null) {
    return;
  }
  if (event.target instanceof Node && rootEl.value.contains(event.target)) {
    return;
  }
  close();
}

function onWindowKeyDown(event: KeyboardEvent) {
  if (isOpen.value && event.key === "Escape") {
    event.stopPropagation();
    close();
    triggerEl.value?.focus();
  }
}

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
  <div ref="rootEl" class="domain-switcher" :class="{ 'domain-switcher--full': fullWidth }">
    <button
      ref="triggerEl"
      type="button"
      class="domain-switcher__trigger"
      :class="{
        'domain-switcher__trigger--compact': compact,
        'domain-switcher__trigger--full': fullWidth,
      }"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :title="compact ? `Раздел: ${activeDomain.title}` : undefined"
      aria-label="Выбор модуля платформы"
      @click="isOpen = !isOpen"
    >
      <template v-if="fullWidth">
        <span class="domain-switcher__full-info">
          <span class="domain-switcher__full-title">{{ activeDomain.title }}</span>
          <span class="domain-switcher__badge">{{ activeDomain.badge }}</span>
        </span>
      </template>
      <span v-else class="domain-switcher__badge">{{ triggerLabel }}</span>

      <UiIcon
        v-if="!compact"
        name="chevronDown"
        :size="14"
        class="domain-switcher__chevron"
        :class="{ 'domain-switcher__chevron--open': isOpen }"
      />
    </button>

    <Transition name="domain-popover">
      <div
        v-if="isOpen"
        class="domain-switcher__menu"
        :class="{ 'domain-switcher__menu--right': compact }"
        role="listbox"
        aria-label="Доступные модули"
      >
        <button
          v-for="domain in PLATFORM_DOMAINS"
          :key="domain.id"
          type="button"
          role="option"
          class="domain-switcher__option"
          :aria-selected="domain.id === activeDomain.id"
          :class="{ 'domain-switcher__option--active': domain.id === activeDomain.id }"
          @click="selectDomain(domain)"
        >
          <div class="domain-switcher__option-main">
            <span class="domain-switcher__option-title">
              {{ domain.title }}
              <span class="domain-switcher__option-tag">{{ domain.badge }}</span>
            </span>
            <span class="domain-switcher__option-desc">{{ domain.description }}</span>
          </div>

          <UiIcon
            v-if="domain.id === activeDomain.id"
            name="check"
            :size="16"
            class="domain-switcher__check"
          />
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.domain-switcher {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}

.domain-switcher--full {
  display: flex;
  width: 100%;
}

.domain-switcher__trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: var(--control-height-sm);
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font: inherit;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.domain-switcher__trigger:hover {
  border-color: var(--color-accent);
}

.domain-switcher__trigger:active {
  transform: scale(0.97);
}

.domain-switcher__trigger:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.domain-switcher__trigger--compact {
  justify-content: center;
  width: 40px;
  height: 32px;
  padding: 0;
  font-size: 13px;
}

.domain-switcher__trigger--full {
  justify-content: space-between;
  width: 100%;
  height: 38px;
  padding: 0 var(--space-3);
  background: var(--color-surface-muted);
  color: var(--color-text);
  text-transform: none;
  letter-spacing: normal;
}

.domain-switcher__full-info {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.domain-switcher__full-title {
  overflow: hidden;
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.domain-switcher__trigger--full .domain-switcher__badge {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.domain-switcher__chevron {
  flex-shrink: 0;
  opacity: 0.8;
  transition: transform var(--duration-fast) var(--ease-out);
}

.domain-switcher__chevron--open {
  transform: rotate(180deg);
}

.domain-switcher__menu {
  position: absolute;
  top: calc(100% + var(--space-2));
  left: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 248px;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
}

.domain-switcher__menu--right {
  top: 0;
  left: calc(100% + var(--space-2));
}

.domain-switcher__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.domain-switcher__option:hover {
  background: var(--color-surface-hover);
}

.domain-switcher__option:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.domain-switcher__option--active {
  border-color: var(--color-border);
  background: var(--color-surface-muted);
}

.domain-switcher__option-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.domain-switcher__option-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.domain-switcher__option-tag {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.domain-switcher__option-desc {
  color: var(--color-text-muted);
  font-size: 12px;
}

.domain-switcher__check {
  flex-shrink: 0;
  color: var(--color-accent);
}

.domain-popover-enter-active,
.domain-popover-leave-active {
  transition:
    opacity var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.domain-popover-enter-from,
.domain-popover-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
</style>
