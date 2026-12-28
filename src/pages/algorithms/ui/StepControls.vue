<script setup lang="ts">
import { computed } from "vue";
import { UiSegmented, type UiSegmentedOption } from "@/shared/ui";

const props = defineProps<{
  index: number;
  count: number;
  playing: boolean;
  waiting: boolean;
}>();

const speed = defineModel<string>("speed", { required: true });

const emit = defineEmits<{
  back: [];
  next: [];
  toggle: [];
  restart: [];
  jump: [position: number];
}>();

const SPEED_OPTIONS: UiSegmentedOption[] = [
  { value: "slow", label: "Медленно" },
  { value: "normal", label: "Обычно" },
  { value: "fast", label: "Быстро" },
];

const progress = computed(() => {
  if (props.count <= 1) {
    return 100;
  }
  return (props.index / (props.count - 1)) * 100;
});

function onScrub(event: Event) {
  const target = event.target as HTMLInputElement;
  emit("jump", Number(target.value));
}
</script>

<template>
  <div class="controls">
    <div class="controls__buttons">
      <button
        type="button"
        class="controls__button"
        title="С начала"
        aria-label="С начала"
        :disabled="index === 0"
        @click="emit('restart')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 5 V19 M19 6 L10 12 L19 18 Z" />
        </svg>
      </button>
      <button
        type="button"
        class="controls__button"
        title="Шаг назад (←)"
        aria-label="Шаг назад"
        :disabled="index === 0"
        @click="emit('back')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6 L9 12 L15 18" /></svg>
      </button>
      <button
        type="button"
        class="controls__play"
        :class="{ 'controls__play--on': playing }"
        :title="playing ? 'Пауза (пробел)' : 'Проиграть (пробел)'"
        :aria-label="playing ? 'Пауза' : 'Проиграть'"
        @click="emit('toggle')"
      >
        <svg v-if="playing" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5 V19 M16 5 V19" />
        </svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19 Z" /></svg>
      </button>
      <button
        type="button"
        class="controls__button"
        :class="{ 'controls__button--wait': waiting }"
        :title="waiting ? 'Сначала ответьте на вопрос' : 'Шаг вперёд (→)'"
        aria-label="Шаг вперёд"
        :disabled="index >= count - 1 || waiting"
        @click="emit('next')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 L15 12 L9 18" /></svg>
      </button>
      <span class="controls__count" aria-live="polite">
        Шаг <strong>{{ index + 1 }}</strong> из {{ count }}
      </span>
      <UiSegmented
        v-model="speed"
        class="controls__speed"
        :options="SPEED_OPTIONS"
        label="Скорость"
      />
    </div>

    <div class="controls__track">
      <span class="controls__fill" :style="{ width: progress + '%' }" aria-hidden="true" />
      <input
        class="controls__range"
        type="range"
        min="0"
        :max="Math.max(count - 1, 0)"
        :value="index"
        aria-label="Перемотка по шагам"
        @input="onScrub"
      />
    </div>
  </div>
</template>

<style scoped>
.controls {
  display: grid;
  gap: var(--space-3);
}

.controls__speed {
  margin-left: auto;
}

.controls__buttons {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.controls__button,
.controls__play {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  transition:
    transform 160ms var(--ease-out),
    background-color 200ms var(--ease-out),
    border-color 200ms var(--ease-out);
}

.controls__play {
  width: 52px;
  height: 52px;
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent, #fff);
  box-shadow: 0 6px 18px color-mix(in srgb, var(--color-accent) 35%, transparent);
}

.controls__play--on {
  animation: controls-breathe 1.6s ease-in-out infinite;
}

.controls__button:hover:not(:disabled),
.controls__play:hover {
  transform: translateY(-1px);
}

.controls__button:active:not(:disabled),
.controls__play:active {
  transform: scale(0.94);
}

.controls__button:disabled {
  opacity: 0.4;
  cursor: default;
}

.controls__button--wait {
  border-style: dashed;
}

.controls__button:focus-visible,
.controls__play:focus-visible,
.controls__range:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.controls__button svg,
.controls__play svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.controls__play svg path {
  fill: currentColor;
}

.controls__play--on svg path {
  fill: none;
}

.controls__count {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
  -webkit-user-select: none;
  user-select: none;
}

.controls__count strong {
  color: var(--color-text);
}

.controls__track {
  position: relative;
  height: 20px;
}

.controls__track::before {
  content: "";
  position: absolute;
  top: 8px;
  right: 0;
  left: 0;
  height: 4px;
  border-radius: 999px;
  background: var(--color-border);
}

.controls__fill {
  position: absolute;
  top: 8px;
  left: 0;
  height: 4px;
  border-radius: 999px;
  background: var(--color-accent);
  transition: width 300ms var(--ease-out);
}

.controls__range {
  position: absolute;
  inset: 0;
  width: 100%;
  margin: 0;
  background: transparent;
  cursor: pointer;
  appearance: none;
}

.controls__range::-webkit-slider-thumb {
  width: 16px;
  height: 16px;
  border: 3px solid var(--color-surface);
  border-radius: 999px;
  background: var(--color-accent);
  box-shadow: 0 1px 4px rgb(0 0 0 / 25%);
  appearance: none;
}

.controls__range::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 3px solid var(--color-surface);
  border-radius: 999px;
  background: var(--color-accent);
}

@keyframes controls-breathe {
  50% {
    box-shadow: 0 6px 26px color-mix(in srgb, var(--color-accent) 55%, transparent);
  }
}
</style>
