<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  clampStep,
  gainedSince,
  isTourSeen,
  markTourSeen,
  placeCard,
  progressText,
  progressValue,
  shadeRects,
  spotBox,
  visibleBox,
  waitText,
  type Box,
  type CardPlace,
  type TourStep,
} from "../lib/tour";
import { tourRequest } from "../model/tourRequests";

const props = withDefaults(
  defineProps<{
    id: string;
    steps: TourStep[];
    autoStart?: boolean;
    delay?: number;
    progress?: Record<string, number>;
  }>(),
  { autoStart: true, delay: 700, progress: () => ({}) },
);

const emit = defineEmits<{ step: [index: number] }>();

const open = ref(false);
const index = ref(0);
const spot = ref<Box | null>(null);
const place = ref<CardPlace>({ top: 0, left: 0, side: "center" });
const card = ref<HTMLElement | null>(null);
const nextButton = ref<HTMLButtonElement | null>(null);

const baseline = ref(0);

let startTimer = 0;
let advanceTimer = 0;
let measureFrame = 0;
let settleTimer = 0;
let lastFocus: HTMLElement | null = null;

const step = computed(() => props.steps[clampStep(index.value, props.steps.length)]);
const isFirst = computed(() => index.value === 0);
const isLast = computed(() => index.value === props.steps.length - 1);
const gained = computed(() => {
  const wait = step.value.waitFor;
  if (wait === undefined) {
    return 0;
  }
  return gainedSince(props.progress, wait, baseline.value);
});
const waiting = computed(() => {
  const wait = step.value.waitFor;
  return wait !== undefined && gained.value < wait.count;
});
const finished = computed(() => {
  const wait = step.value.waitFor;
  return wait !== undefined && gained.value >= wait.count;
});
const nextLabel = computed(() => {
  if (waiting.value) {
    return "Пропустить шаг";
  }
  if (isLast.value) {
    return "Понятно";
  }
  return "Дальше";
});
const shades = computed(() => {
  if (spot.value === null) {
    return [];
  }
  return shadeRects(spot.value, screenSize());
});

const titleId = computed(() => "tour-" + props.id + "-title");
const textId = computed(() => "tour-" + props.id + "-text");

const spotStyle = computed(() => {
  if (spot.value === null) {
    return { opacity: "0" };
  }
  return {
    top: spot.value.top + "px",
    left: spot.value.left + "px",
    width: spot.value.width + "px",
    height: spot.value.height + "px",
  };
});

const cardStyle = computed(() => ({
  top: place.value.top + "px",
  left: place.value.left + "px",
}));

function screenSize() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function findTarget(): HTMLElement | null {
  if (step.value.target === "") {
    return null;
  }
  const element = document.querySelector(step.value.target);
  if (element instanceof HTMLElement) {
    return element;
  }
  return null;
}

function measure() {
  if (!open.value) {
    return;
  }
  const target = findTarget();
  let box: Box | null = null;
  if (target !== null) {
    const rect = target.getBoundingClientRect();
    const width = Math.max(rect.width, target.scrollWidth);
    const left = rect.left - (width - rect.width) / 2;
    const raw = { top: rect.top, left: left, width: width, height: rect.height };
    if (visibleBox(raw, screenSize())) {
      box = spotBox(raw);
    }
  }
  spot.value = box;
  let size = { width: 340, height: 220 };
  if (card.value !== null) {
    size = { width: card.value.offsetWidth, height: card.value.offsetHeight };
  }
  place.value = placeCard(box, size, screenSize(), step.value.side ?? "right");
}

function scheduleMeasure() {
  window.cancelAnimationFrame(measureFrame);
  measureFrame = window.requestAnimationFrame(measure);
}

function boxStyle(box: Box) {
  return {
    top: box.top + "px",
    left: box.left + "px",
    width: box.width + "px",
    height: box.height + "px",
  };
}

async function showStep() {
  window.clearTimeout(advanceTimer);
  const wait = step.value.waitFor;
  if (wait !== undefined) {
    baseline.value = progressValue(props.progress, wait.key);
  }
  emit("step", index.value);
  await nextTick();
  const target = findTarget();
  if (target !== null) {
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  measure();
  window.clearTimeout(settleTimer);
  settleTimer = window.setTimeout(measure, 360);
  if (nextButton.value !== null && !waiting.value) {
    nextButton.value.focus({ preventScroll: true });
  }
}

function start() {
  if (props.steps.length === 0) {
    return;
  }
  place.value = placeCard(null, { width: 340, height: 220 }, screenSize(), "center");
  if (document.activeElement instanceof HTMLElement) {
    lastFocus = document.activeElement;
  }
  index.value = 0;
  open.value = true;
  window.addEventListener("resize", scheduleMeasure);
  window.addEventListener("scroll", scheduleMeasure, true);
  showStep();
}

function finish() {
  window.clearTimeout(advanceTimer);
  open.value = false;
  markTourSeen(props.id);
  window.removeEventListener("resize", scheduleMeasure);
  window.removeEventListener("scroll", scheduleMeasure, true);
  if (lastFocus !== null) {
    lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }
}

function next() {
  if (isLast.value) {
    finish();
    return;
  }
  index.value = index.value + 1;
  showStep();
}

function back() {
  if (isFirst.value) {
    return;
  }
  index.value = index.value - 1;
  showStep();
}

function goTo(position: number) {
  index.value = clampStep(position, props.steps.length);
  showStep();
}

function focusables(): HTMLElement[] {
  if (card.value === null) {
    return [];
  }
  const found = card.value.querySelectorAll<HTMLElement>("button:not(:disabled)");
  const list: HTMLElement[] = [];
  for (const element of found) {
    list.push(element);
  }
  return list;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    finish();
    return;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    next();
    return;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    back();
    return;
  }
  if (event.key === "Tab") {
    const list = focusables();
    if (list.length === 0) {
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

watch(finished, (value) => {
  if (value && open.value) {
    window.clearTimeout(advanceTimer);
    advanceTimer = window.setTimeout(next, 1100);
  }
});

watch(tourRequest, () => {
  window.clearTimeout(startTimer);
  start();
});

onMounted(() => {
  if (props.autoStart && !isTourSeen(props.id)) {
    startTimer = window.setTimeout(start, props.delay);
  }
});

onBeforeUnmount(() => {
  window.clearTimeout(startTimer);
  window.clearTimeout(settleTimer);
  window.clearTimeout(advanceTimer);
  window.cancelAnimationFrame(measureFrame);
  window.removeEventListener("resize", scheduleMeasure);
  window.removeEventListener("scroll", scheduleMeasure, true);
});

defineExpose({ start });
</script>

<template>
  <Teleport to="body">
    <Transition name="tour-fade">
      <div v-if="open" class="tour" @keydown="onKeydown">
        <div v-if="spot === null" class="tour__shade tour__shade--full" />
        <div
          v-for="(box, position) in shades"
          :key="position"
          class="tour__shade"
          :style="boxStyle(box)"
        />
        <div class="tour__spot" :style="spotStyle" aria-hidden="true" />

        <section
          ref="card"
          class="tour__card"
          :class="'tour__card--' + place.side"
          :style="cardStyle"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="textId"
        >
          <Transition name="tour-step" mode="out-in" @after-enter="measure">
            <div :key="index" class="tour__body">
              <svg
                v-if="step.target === ''"
                class="tour__art"
                viewBox="0 0 160 70"
                aria-hidden="true"
              >
                <path class="tour__art-edge" d="M24 50 L64 18" pathLength="1" />
                <path class="tour__art-edge tour__art-edge--2" d="M64 18 L104 46" pathLength="1" />
                <path class="tour__art-edge tour__art-edge--3" d="M104 46 L140 20" pathLength="1" />
                <circle class="tour__art-vertex" cx="24" cy="50" r="8" />
                <circle class="tour__art-vertex tour__art-vertex--2" cx="64" cy="18" r="8" />
                <circle class="tour__art-vertex tour__art-vertex--3" cx="104" cy="46" r="8" />
                <circle class="tour__art-vertex tour__art-vertex--4" cx="140" cy="20" r="8" />
              </svg>
              <p class="tour__count">{{ progressText(index, steps.length) }}</p>
              <h2 :id="titleId" class="tour__title">{{ step.title }}</h2>
              <p :id="textId" class="tour__text">{{ step.text }}</p>
              <p
                v-if="step.waitFor"
                class="tour__wait"
                :class="{ 'tour__wait--done': finished }"
                role="status"
              >
                <svg v-if="finished" class="tour__wait-mark" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" pathLength="1" />
                </svg>
                <span v-else class="tour__wait-dot" aria-hidden="true" />
                {{ waitText(gained, step.waitFor.count) }}
              </p>
            </div>
          </Transition>

          <div class="tour__dots" aria-hidden="true">
            <button
              v-for="(item, position) in steps"
              :key="item.title"
              type="button"
              class="tour__dot"
              :class="{
                'tour__dot--active': position === index,
                'tour__dot--done': position < index,
              }"
              tabindex="-1"
              @click="goTo(position)"
            />
          </div>

          <div class="tour__actions">
            <button type="button" class="tour__skip" @click="finish">Пропустить</button>
            <div class="tour__nav">
              <button v-if="!isFirst" type="button" class="tour__back" @click="back">Назад</button>
              <button
                ref="nextButton"
                type="button"
                class="tour__next"
                :class="{ 'tour__next--quiet': waiting }"
                @click="next"
              >
                {{ nextLabel }}
              </button>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.tour {
  position: fixed;
  inset: 0;
  z-index: 60;
  pointer-events: none;
}

.tour__shade {
  position: absolute;
  background: rgb(8 14 30 / 55%);
  pointer-events: auto;
  transition:
    top 420ms var(--ease-out),
    left 420ms var(--ease-out),
    width 420ms var(--ease-out),
    height 420ms var(--ease-out);
}

.tour__shade--full {
  inset: 0;
}

.tour__wait {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: var(--space-1) 0 0;
  padding: 6px var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: var(--font-size-sm);
  font-weight: 600;
  transition:
    background-color 260ms var(--ease-out),
    color 260ms var(--ease-out);
}

.tour__wait--done {
  background: var(--graph-green-fill);
  color: var(--color-success);
  animation: tour-done 420ms var(--ease-spring);
}

.tour__wait-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: currentColor;
  animation: tour-wait 1.2s ease-in-out infinite;
}

.tour__wait-mark {
  flex: none;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: tour-draw 360ms var(--ease-out) forwards;
}

.tour__spot {
  position: absolute;
  border-radius: 14px;
  box-shadow:
    0 0 0 2px var(--color-accent),
    0 0 24px 4px color-mix(in srgb, var(--color-accent) 35%, transparent);
  pointer-events: none;
  transition:
    top 420ms var(--ease-out),
    left 420ms var(--ease-out),
    width 420ms var(--ease-out),
    height 420ms var(--ease-out),
    opacity 200ms var(--ease-out);
}

.tour__spot::after {
  content: "";
  position: absolute;
  inset: -2px;
  border: 2px solid var(--color-accent);
  border-radius: inherit;
  animation: tour-pulse 1.8s ease-out infinite;
}

.tour__card {
  position: absolute;
  pointer-events: auto;
  display: grid;
  gap: var(--space-3);
  width: min(340px, calc(100vw - 24px));
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-popover);
  transition:
    top 420ms var(--ease-out),
    left 420ms var(--ease-out);
}

.tour__body {
  display: grid;
  gap: var(--space-1);
}

.tour__count {
  margin: 0;
  color: var(--color-accent);
  font-size: var(--font-size-sm);
  font-weight: 600;
  -webkit-user-select: none;
  user-select: none;
}

.tour__title {
  margin: 0;
  font-size: var(--font-size-lg);
}

.tour__text {
  margin: 0;
  color: var(--color-text-muted);
  line-height: 1.5;
}

.tour__art {
  width: 160px;
  height: 70px;
  margin-bottom: var(--space-1);
}

.tour__art-edge {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: tour-draw 500ms var(--ease-out) 200ms forwards;
}

.tour__art-edge--2 {
  animation-delay: 550ms;
}

.tour__art-edge--3 {
  animation-delay: 900ms;
}

.tour__art-vertex {
  fill: var(--color-surface);
  stroke: var(--color-accent);
  stroke-width: 3;
  transform-box: fill-box;
  transform-origin: center;
  animation: tour-pop 360ms var(--ease-spring) backwards;
}

.tour__art-vertex--2 {
  animation-delay: 350ms;
}

.tour__art-vertex--3 {
  animation-delay: 700ms;
}

.tour__art-vertex--4 {
  animation-delay: 1050ms;
}

.tour__dots {
  display: flex;
  gap: 6px;
}

.tour__dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: var(--color-border);
  cursor: pointer;
  transition:
    width 300ms var(--ease-out),
    background-color 300ms var(--ease-out);
}

.tour__dot:hover {
  background: var(--color-accent-hover);
}

.tour__dot--done {
  background: color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
}

.tour__dot--active {
  width: 22px;
  background: var(--color-accent);
}

.tour__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.tour__nav {
  display: flex;
  gap: var(--space-2);
}

.tour__skip,
.tour__back,
.tour__next {
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.tour__skip {
  padding: 0;
  border: none;
  background: none;
  color: var(--color-text-muted);
}

.tour__skip:hover {
  color: var(--color-text);
}

.tour__back {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
}

.tour__back:hover {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
}

.tour__next {
  border: 1px solid var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent, #fff);
}

.tour__next:hover {
  border-color: var(--color-accent-hover);
  background: var(--color-accent-hover);
}

.tour__next--quiet {
  border-color: var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-muted);
}

.tour__next--quiet:hover {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.tour__skip:focus-visible,
.tour__back:focus-visible,
.tour__next:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.tour-fade-enter-active,
.tour-fade-leave-active {
  transition: opacity 240ms var(--ease-out);
}

.tour-fade-enter-from,
.tour-fade-leave-to {
  opacity: 0;
}

.tour-fade-enter-active .tour__card {
  animation: tour-rise 360ms var(--ease-spring);
}

.tour-step-enter-active,
.tour-step-leave-active {
  transition:
    opacity 180ms var(--ease-out),
    transform 180ms var(--ease-out);
}

.tour-step-enter-from {
  opacity: 0;
  transform: translateX(10px);
}

.tour-step-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}

@keyframes tour-pulse {
  from {
    opacity: 0.8;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(1.04);
  }
}

@keyframes tour-wait {
  50% {
    opacity: 0.3;
    transform: scale(0.7);
  }
}

@keyframes tour-done {
  40% {
    transform: scale(1.04);
  }
}

@keyframes tour-draw {
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes tour-pop {
  from {
    transform: scale(0);
  }
}

@keyframes tour-rise {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tour__spot::after,
  .tour__art-edge,
  .tour__art-vertex,
  .tour__wait-dot,
  .tour__wait-mark,
  .tour__wait--done {
    animation: none;
  }

  .tour__art-edge,
  .tour__wait-mark {
    stroke-dashoffset: 0;
  }
}

:root[data-motion="off"] .tour__art-edge,
:root[data-motion="off"] .tour__wait-mark {
  stroke-dashoffset: 0;
}
</style>
