<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { tooltipShift, visibleBounds, type UiTooltipSide } from "./tooltip";

withDefaults(
  defineProps<{
    text: string;
    hotkey?: string;
    side?: UiTooltipSide;
  }>(),
  {
    hotkey: "",
    side: "top",
  },
);

const bubble = ref<HTMLElement | null>(null);
const hovered = ref(false);
const focused = ref(false);
const shift = ref(0);

const open = computed(() => hovered.value || focused.value);

watch(
  open,
  () => {
    if (bubble.value === null) {
      return;
    }
    const rect = bubble.value.getBoundingClientRect();
    const left = rect.left - shift.value;
    const right = rect.right - shift.value;
    shift.value = tooltipShift(left, right, visibleBounds(bubble.value));
  },
  { flush: "post" },
);

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType !== "touch") {
    hovered.value = true;
  }
}

function onFocusIn(event: FocusEvent) {
  if (event.target instanceof Element && event.target.matches(":focus-visible")) {
    focused.value = true;
  }
}

function close() {
  hovered.value = false;
  focused.value = false;
}
</script>

<template>
  <span
    class="ui-tooltip"
    @pointerenter="onPointerEnter"
    @pointerleave="hovered = false"
    @focusin="onFocusIn"
    @focusout="focused = false"
    @click="close"
    @keydown.esc="close"
  >
    <slot />
    <Transition name="ui-tooltip">
      <span
        v-if="open"
        ref="bubble"
        class="ui-tooltip__bubble"
        :class="'ui-tooltip__bubble--' + side"
        :style="{ '--ui-tooltip-shift': shift + 'px' }"
        aria-hidden="true"
      >
        {{ text }}
        <kbd v-if="hotkey !== ''" class="ui-tooltip__key">{{ hotkey }}</kbd>
      </span>
    </Transition>
  </span>
</template>

<style scoped>
:where(.ui-tooltip) {
  position: relative;
  display: inline-flex;
}

.ui-tooltip__bubble {
  position: absolute;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: max-content;
  max-width: min(320px, calc(100vw - 16px));
  padding: 6px 10px;
  border-radius: var(--radius-md);
  background: var(--color-text);
  color: var(--color-surface);
  font-size: var(--font-size-sm);
  font-weight: 600;
  pointer-events: none;
  -webkit-user-select: none;
  user-select: none;
}

.ui-tooltip__bubble--top,
.ui-tooltip__bubble--bottom {
  left: calc(50% + var(--ui-tooltip-shift));
  transform: translateX(-50%);
}

.ui-tooltip__bubble--top {
  bottom: calc(100% + 12px);
}

.ui-tooltip__bubble--bottom {
  top: calc(100% + 12px);
}

.ui-tooltip__bubble--left,
.ui-tooltip__bubble--right {
  top: 50%;
  transform: translateY(-50%);
}

.ui-tooltip__bubble--left {
  right: calc(100% + 12px);
}

.ui-tooltip__bubble--right {
  left: calc(100% + 12px);
}

.ui-tooltip__key {
  flex-shrink: 0;
  padding: 1px 6px;
  border: 1px solid currentColor;
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: 11px;
  opacity: 0.7;
}

.ui-tooltip-enter-active {
  transition:
    opacity var(--duration-fast) var(--ease-out) 250ms,
    transform var(--duration-fast) var(--ease-out) 250ms;
}

.ui-tooltip-leave-active {
  transition:
    opacity var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.ui-tooltip-enter-from,
.ui-tooltip-leave-to {
  opacity: 0;
}

.ui-tooltip__bubble--top.ui-tooltip-enter-from,
.ui-tooltip__bubble--top.ui-tooltip-leave-to {
  transform: translate(-50%, 6px);
}

.ui-tooltip__bubble--bottom.ui-tooltip-enter-from,
.ui-tooltip__bubble--bottom.ui-tooltip-leave-to {
  transform: translate(-50%, -6px);
}

.ui-tooltip__bubble--left.ui-tooltip-enter-from,
.ui-tooltip__bubble--left.ui-tooltip-leave-to {
  transform: translate(6px, -50%);
}

.ui-tooltip__bubble--right.ui-tooltip-enter-from,
.ui-tooltip__bubble--right.ui-tooltip-leave-to {
  transform: translate(-6px, -50%);
}
</style>
