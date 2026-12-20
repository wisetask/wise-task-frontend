<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  arrangements,
  combFarewellFact,
  combNameFacts,
  findDuplicatePair,
  generateDerangement,
  orbitLetters,
  orbitPositions,
  orbitSize,
  sampleOrderedIndices,
} from "../../lib/comb/nameCombinatorics";

const props = withDefaults(
  defineProps<{ firstName: string; initials: string; breaking?: boolean }>(),
  { breaking: false },
);

const SIZE = 170;
const CENTER = { x: SIZE / 2, y: SIZE / 2 };
const RADIUS = 65;

const size = computed(() => orbitSize(props.firstName));
const positions = computed(() => orbitPositions(size.value, CENTER, RADIUS));
const letters = computed(() => orbitLetters(props.firstName, size.value));
const facts = computed(() => combNameFacts(props.firstName, size.value));
const duplicatePair = computed(() => findDuplicatePair(letters.value));

const factIndex = ref(-1);
const clickStep = ref(0);

function nextFact() {
  factIndex.value = (factIndex.value + 1) % facts.value.length;
  clickStep.value += 1;
}

const fact = computed(() => {
  if (props.breaking) {
    return combFarewellFact(size.value);
  }
  return factIndex.value === -1 ? "Нажмите на кружок" : facts.value[factIndex.value];
});

const targetIndices = computed<number[]>(() => {
  if (props.breaking || factIndex.value === 0) {
    return generateDerangement(size.value, 2026 + clickStep.value * 37);
  }
  return Array.from({ length: size.value }, (_, i) => i);
});

const subsetIndices = computed<Set<number>>(() => {
  if (factIndex.value !== 1) return new Set();
  const count = Math.max(2, Math.floor(size.value / 2));
  return new Set(sampleOrderedIndices(size.value, count, 509 + clickStep.value * 19));
});

const orderedTuple = computed<number[]>(() => {
  if (factIndex.value !== 2) return [];
  return sampleOrderedIndices(size.value, Math.min(3, size.value), 811 + clickStep.value * 23);
});

const tuplePolyline = computed<string>(() => {
  if (orderedTuple.value.length < 2) return "";
  return orderedTuple.value
    .map((idx) => `${positions.value[idx].x},${positions.value[idx].y}`)
    .join(" ");
});

function tileState(index: number): "normal" | "active" | "dimmed" | "pigeonhole" {
  if (factIndex.value === 0) {
    return "active";
  }
  if (factIndex.value === 1) {
    return subsetIndices.value.has(index) ? "active" : "dimmed";
  }
  if (factIndex.value === 2) {
    return orderedTuple.value.includes(index) ? "active" : "dimmed";
  }
  if (factIndex.value === 3) {
    if (duplicatePair.value.length === 2) {
      return duplicatePair.value.includes(index) ? "pigeonhole" : "dimmed";
    }
    return "active";
  }
  return "normal";
}

function tupleOrderBadge(index: number): number {
  if (factIndex.value !== 2) return 0;
  return orderedTuple.value.indexOf(index) + 1;
}

function tileStyle(index: number): Record<string, string> {
  const targetIdx = targetIndices.value[index];
  const pos = positions.value[targetIdx];
  const basePos = positions.value[index];

  const dx = ((pos.x - CENTER.x) / RADIUS) * 34;
  const dy = ((pos.y - CENTER.y) / RADIUS) * 34;

  const shiftX = pos.x - basePos.x;
  const shiftY = pos.y - basePos.y;

  return {
    "--shift-x": `${Math.round(shiftX * 10) / 10}px`,
    "--shift-y": `${Math.round(shiftY * 10) / 10}px`,
    "--break-dx": `${Math.round(dx)}px`,
    "--break-dy": `${Math.round(dy)}px`,
    "--pulse-delay": `${(index / size.value) * 6}s`,
    transitionDelay: `${index * 35}ms`,
  };
}

const root = ref<HTMLElement | null>(null);
const visible = ref(true);
let observer: IntersectionObserver | null = null;

onMounted(() => {
  if (root.value === null || typeof IntersectionObserver === "undefined") {
    return;
  }
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      visible.value = entry.isIntersecting;
    }
  });
  observer.observe(root.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

const ariaHint = computed(
  () =>
    `Орбита перестановок (${size.value} элементов, A(${size.value}, 3) = ${arrangements(size.value, 3)})`,
);
</script>

<template>
  <div
    ref="root"
    class="comb-orbit"
    :class="{
      'comb-orbit--breaking': breaking,
      'comb-orbit--paused': !visible && !breaking,
      'comb-orbit--interactive': factIndex !== -1,
    }"
  >
    <div class="comb-orbit__stage">
      <svg class="comb-orbit__svg" :viewBox="'0 0 ' + SIZE + ' ' + SIZE" aria-hidden="true">
        <circle class="comb-orbit__ring" :cx="CENTER.x" :cy="CENTER.y" :r="RADIUS" />

        <polyline
          v-if="tuplePolyline !== ''"
          class="comb-orbit__tuple-line"
          :points="tuplePolyline"
        />

        <g
          v-for="(pos, index) in positions"
          :key="'tile-' + index"
          class="comb-orbit__tile-drift"
          :style="tileStyle(index)"
        >
          <g class="comb-orbit__tile" :class="'comb-orbit__tile--' + tileState(index)">
            <rect
              class="comb-orbit__box"
              :x="pos.x - 10.5"
              :y="pos.y - 10.5"
              width="21"
              height="21"
              rx="6"
            />
            <text
              class="comb-orbit__letter"
              :x="pos.x"
              :y="pos.y"
              text-anchor="middle"
              dominant-baseline="central"
            >
              {{ letters[index] }}
            </text>

            <g v-if="tupleOrderBadge(index) > 0" class="comb-orbit__order">
              <circle :cx="pos.x + 9" :cy="pos.y - 9" r="5.5" />
              <text :x="pos.x + 9" :y="pos.y - 9" text-anchor="middle" dominant-baseline="central">
                {{ tupleOrderBadge(index) }}
              </text>
            </g>
          </g>
        </g>
      </svg>

      <button
        type="button"
        class="comb-orbit__avatar"
        :disabled="breaking"
        :aria-label="ariaHint"
        :title="ariaHint"
        @click="nextFact"
      >
        {{ initials }}
      </button>
    </div>

    <p
      class="comb-orbit__fact"
      :class="{ 'comb-orbit__fact--hint': factIndex === -1 }"
      aria-live="polite"
    >
      {{ fact }}
    </p>
  </div>
</template>

<style scoped>
.comb-orbit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  width: 190px;
  flex-shrink: 0;
}

.comb-orbit__stage {
  position: relative;
  width: 170px;
  height: 170px;
}

.comb-orbit__svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.comb-orbit__ring {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 1.5;
  stroke-dasharray: 4 5;
  stroke-opacity: 0.35;
  transform-box: view-box;
  transform-origin: 50% 50%;
  animation: comb-ring-spin 80s linear infinite;
  transition: stroke-opacity 360ms var(--ease-out);
}

.comb-orbit__tuple-line {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-opacity: 0.65;
  animation: comb-tuple-in 320ms var(--ease-out) both;
}

.comb-orbit__tile-drift {
  transform: translate(var(--shift-x), var(--shift-y));
  transition:
    transform 560ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 560ms var(--ease-out);
}

.comb-orbit__box {
  fill: var(--graph-vertex-fill);
  stroke: var(--graph-vertex-stroke);
  stroke-width: 1.8;
  animation: comb-tile-pulse 6s var(--ease-out) var(--pulse-delay) infinite;
  transition:
    fill var(--duration) var(--ease-out),
    stroke var(--duration) var(--ease-out),
    opacity var(--duration) var(--ease-out);
}

.comb-orbit--interactive .comb-orbit__box {
  animation: none;
}

.comb-orbit__letter {
  fill: var(--graph-vertex-text);
  font-size: 11px;
  font-weight: 800;
  pointer-events: none;
  user-select: none;
  transition: opacity var(--duration) var(--ease-out);
}

.comb-orbit__tile--active .comb-orbit__box {
  fill: color-mix(in srgb, var(--color-accent) 24%, var(--graph-vertex-fill));
  stroke: var(--color-accent);
}

.comb-orbit__tile--dimmed .comb-orbit__box,
.comb-orbit__tile--dimmed .comb-orbit__letter {
  opacity: 0.32;
}

.comb-orbit__tile--pigeonhole .comb-orbit__box {
  fill: color-mix(in srgb, var(--color-accent-secondary) 28%, var(--graph-vertex-fill));
  stroke: var(--color-accent-secondary);
}

.comb-orbit__order circle {
  fill: var(--color-accent);
}

.comb-orbit__order text {
  fill: var(--color-on-accent);
  font-size: 8px;
  font-weight: 800;
}

.comb-orbit__avatar {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 62px;
  height: 62px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: var(--shadow-accent);
  color: var(--color-on-accent);
  font: inherit;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.5px;
  cursor: pointer;
  transform: translate(-50%, -50%);
  transition:
    transform var(--duration-fast) var(--ease-out),
    opacity 420ms var(--ease-out);
}

.comb-orbit__avatar:hover {
  transform: translate(-50%, -50%) scale(1.05);
}

.comb-orbit__avatar:active {
  transform: translate(-50%, -50%) scale(0.96);
}

.comb-orbit__avatar:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 3px;
}

.comb-orbit__fact {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  width: 100%;
  height: calc(1.3em * 3);
  margin: 0;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--font-size-sm);
  line-height: 1.3;
  text-align: center;
}

.comb-orbit__fact--hint {
  color: var(--color-text-muted);
}

.comb-orbit--paused .comb-orbit__ring,
.comb-orbit--paused .comb-orbit__box,
.comb-orbit--breaking .comb-orbit__ring,
.comb-orbit--breaking .comb-orbit__box {
  animation-play-state: paused;
}

.comb-orbit--breaking .comb-orbit__ring {
  stroke-opacity: 0;
}

.comb-orbit--breaking .comb-orbit__tile-drift {
  opacity: 0;
  transform: translate(
    calc(var(--shift-x) + var(--break-dx)),
    calc(var(--shift-y) + var(--break-dy))
  );
}

.comb-orbit--breaking .comb-orbit__avatar {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.4);
}

@keyframes comb-ring-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes comb-tile-pulse {
  0%,
  12% {
    fill: color-mix(in srgb, var(--color-accent) 26%, var(--graph-vertex-fill));
    stroke: var(--color-accent);
  }
  30%,
  100% {
    fill: var(--graph-vertex-fill);
    stroke: var(--graph-vertex-stroke);
  }
}

@keyframes comb-tuple-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 0.65;
  }
}

@media (prefers-reduced-motion: reduce) {
  .comb-orbit__ring,
  .comb-orbit__box {
    animation: none;
  }
}
</style>
