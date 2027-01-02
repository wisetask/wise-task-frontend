<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { backdropsAllowed } from "@/shared/lib/backdrops";

const props = withDefaults(
  defineProps<{
    progress?: number;
    state?: "idle" | "error" | "success";
  }>(),
  {
    progress: 0,
    state: "idle",
  },
);

interface TriangleCell {
  id: number;
  points: string;
  cx: number;
  cy: number;
  phase: number;
}

interface PulseWave {
  id: number;
  x: number;
  y: number;
  born: number;
}

const DEPTH = 4; // 81 треугольник
const PULSE_LIFE = 1.35;
const MAX_PULSES = 6;

function buildSierpinski(depth: number): TriangleCell[] {
  const cells: TriangleCell[] = [];
  let seq = 0;

  const top = { x: 500, y: 75 };
  const left = { x: 65, y: 845 };
  const right = { x: 935, y: 845 };

  function subdivide(
    a: { x: number; y: number },
    b: { x: number; y: number },
    c: { x: number; y: number },
    level: number,
  ) {
    if (level === 0) {
      const cx = (a.x + b.x + c.x) / 3;
      const cy = (a.y + b.y + c.y) / 3;
      cells.push({
        id: seq,
        points: `${a.x.toFixed(1)},${a.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)} ${c.x.toFixed(1)},${c.y.toFixed(1)}`,
        cx,
        cy,
        phase: (seq * 0.6180339) % (Math.PI * 2),
      });
      seq += 1;
      return;
    }

    const ab = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const bc = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
    const ca = { x: (c.x + a.x) / 2, y: (c.y + a.y) / 2 };

    subdivide(a, ab, ca, level - 1);
    subdivide(ab, b, bc, level - 1);
    subdivide(ca, bc, c, level - 1);
  }

  subdivide(top, left, right, depth);
  cells.sort((u, v) => (Math.abs(u.cy - v.cy) > 6 ? u.cy - v.cy : u.cx - v.cx));
  return cells.map((cell, idx) => ({ ...cell, id: idx }));
}

const cells = buildSierpinski(DEPTH);

const svgElement = ref<SVGSVGElement | null>(null);
const pointer = ref<{ x: number; y: number } | null>(null);
const smoothPointer = ref<{ x: number; y: number } | null>(null);
const influence = ref(0);
const time = ref(0);
const pulses = ref<PulseWave[]>([]);

let frame = 0;
let lastFrame = 0;
let pulseSeq = 0;

const litCount = computed(() => {
  if (props.state === "success") return cells.length;
  const clamped = Math.max(0, Math.min(1, props.progress));
  return Math.round(clamped * cells.length);
});

function toScene(event: MouseEvent): { x: number; y: number } | null {
  if (!svgElement.value) return null;
  const matrix = svgElement.value.getScreenCTM();
  if (!matrix) return null;
  const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return { x: pt.x, y: pt.y };
}

function onPointerMove(event: PointerEvent) {
  pointer.value = toScene(event);
}

function onPointerLeave() {
  pointer.value = null;
}

function onClick(event: MouseEvent) {
  const pt = toScene(event);
  if (!pt) return;
  pulseSeq += 1;
  const next = pulses.value.concat([{ id: pulseSeq, x: pt.x, y: pt.y, born: time.value }]);
  pulses.value = next.slice(-MAX_PULSES);
}

function cellHighlight(cell: TriangleCell): number {
  let boost = 0;

  if (smoothPointer.value && influence.value > 0.01) {
    const dist = Math.hypot(cell.cx - smoothPointer.value.x, cell.cy - smoothPointer.value.y);
    if (dist < 170) {
      boost = Math.max(boost, (1 - dist / 170) * influence.value);
    }
  }

  for (const p of pulses.value) {
    const age = time.value - p.born;
    if (age < 0 || age > PULSE_LIFE) continue;
    const waveRadius = age * 340;
    const dist = Math.hypot(cell.cx - p.x, cell.cy - p.y);
    const band = Math.abs(dist - waveRadius);
    if (band < 65) {
      const fade = 1 - age / PULSE_LIFE;
      boost = Math.max(boost, (1 - band / 65) * fade * 1.15);
    }
  }

  return Math.min(1, boost);
}

function cellTransform(cell: TriangleCell, boost: number): string {
  const breathe = Math.sin(time.value * 1.4 + cell.phase) * 0.03;
  const scale = 1 + breathe + boost * 0.14;
  return `translate(${cell.cx}px, ${cell.cy}px) scale(${scale.toFixed(3)}) translate(${-cell.cx}px, ${-cell.cy}px)`;
}

function tick(now: number) {
  const dt = lastFrame === 0 ? 0 : Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;

  if (backdropsAllowed()) {
    time.value = now / 1000;
  }

  if (pointer.value) {
    const from = smoothPointer.value ?? pointer.value;
    const k = 1 - Math.exp(-5 * dt);
    smoothPointer.value = {
      x: from.x + (pointer.value.x - from.x) * k,
      y: from.y + (pointer.value.y - from.y) * k,
    };
    influence.value += (1 - influence.value) * (1 - Math.exp(-4 * dt));
  } else if (smoothPointer.value) {
    influence.value += (0 - influence.value) * (1 - Math.exp(-3 * dt));
    if (influence.value < 0.01) {
      influence.value = 0;
      smoothPointer.value = null;
    }
  }

  if (pulses.value.length > 0) {
    const alive = pulses.value.filter((p) => time.value - p.born <= PULSE_LIFE);
    if (alive.length !== pulses.value.length) {
      pulses.value = alive;
    }
  }

  frame = window.requestAnimationFrame(tick);
}

onMounted(() => {
  if (typeof window.requestAnimationFrame === "function") {
    frame = window.requestAnimationFrame(tick);
  }
});

onBeforeUnmount(() => {
  window.cancelAnimationFrame(frame);
});
</script>

<template>
  <div class="comb-auth-scene" :class="'comb-auth-scene--' + state">
    <svg
      ref="svgElement"
      class="comb-auth-scene__svg"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      @pointermove="onPointerMove"
      @pointerleave="onPointerLeave"
      @click="onClick"
    >
      <polygon class="comb-auth-scene__outline" points="500,75 65,845 935,845" />

      <polygon
        v-for="cell in cells"
        :key="cell.id"
        class="comb-auth-scene__cell"
        :class="{
          'comb-auth-scene__cell--lit': cell.id < litCount,
          'comb-auth-scene__cell--accent': cell.id === litCount - 1 && props.state === 'idle',
        }"
        :points="cell.points"
        :style="{
          transform: cellTransform(cell, cellHighlight(cell)),
          '--hover-boost': cellHighlight(cell).toFixed(2),
          animationDelay: props.state === 'success' ? cell.id * 14 + 'ms' : '0ms',
        }"
      />
    </svg>

    <div class="comb-auth-scene__content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.comb-auth-scene {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(
      circle at 24% 20%,
      color-mix(in srgb, var(--color-accent) 18%, transparent),
      transparent 58%
    ),
    radial-gradient(
      circle at 82% 86%,
      color-mix(in srgb, var(--color-accent-secondary) 12%, transparent),
      transparent 55%
    ),
    var(--color-page);
}

.comb-auth-scene__svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: crosshair;
}

.comb-auth-scene__content {
  position: relative;
  height: 100%;
  pointer-events: none;
}

.comb-auth-scene__content :deep(a),
.comb-auth-scene__content :deep(button) {
  pointer-events: auto;
}

.comb-auth-scene__outline {
  fill: none;
  stroke: color-mix(in srgb, var(--color-accent) 22%, var(--color-border));
  stroke-width: 1.5;
  stroke-dasharray: 6 6;
  vector-effect: non-scaling-stroke;
}

.comb-auth-scene__cell {
  fill: color-mix(
    in srgb,
    var(--color-accent) calc(4% + var(--hover-boost, 0) * 26%),
    var(--color-surface)
  );
  stroke: color-mix(
    in srgb,
    var(--color-accent) calc(28% + var(--hover-boost, 0) * 65%),
    var(--color-border)
  );
  stroke-width: 1.4;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
  transition:
    fill 260ms var(--ease-out),
    stroke 260ms var(--ease-out);
}

.comb-auth-scene__cell--lit {
  fill: color-mix(in srgb, var(--color-accent) 34%, var(--color-surface));
  stroke: var(--color-accent);
  stroke-width: 1.8;
}

.comb-auth-scene__cell--accent {
  fill: color-mix(in srgb, var(--color-accent-secondary) 32%, var(--color-surface));
  stroke: var(--color-accent-secondary);
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--color-accent-secondary) 55%, transparent));
}

.comb-auth-scene--error .comb-auth-scene__svg {
  animation: comb-scene-shake 420ms linear;
}

.comb-auth-scene--error .comb-auth-scene__cell--lit {
  fill: color-mix(in srgb, var(--color-danger) 28%, var(--color-surface));
  stroke: var(--color-danger);
}

.comb-auth-scene--success .comb-auth-scene__cell {
  fill: color-mix(in srgb, var(--color-success) 32%, var(--color-surface));
  stroke: var(--color-success);
  animation: comb-scene-wave 650ms var(--ease-out) both;
}

@keyframes comb-scene-wave {
  40% {
    fill: color-mix(in srgb, var(--color-success) 55%, var(--color-surface));
  }
}

@keyframes comb-scene-shake {
  20% {
    transform: translateX(-10px);
  }
  40% {
    transform: translateX(9px);
  }
  60% {
    transform: translateX(-6px);
  }
  80% {
    transform: translateX(4px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .comb-auth-scene--error .comb-auth-scene__svg,
  .comb-auth-scene--success .comb-auth-scene__cell {
    animation: none;
  }
}
</style>
