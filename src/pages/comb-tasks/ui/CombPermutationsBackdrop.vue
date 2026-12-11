<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { motionAllowed } from "@/shared/lib/motion";

interface MatrixConfig {
  id: number;
  x: number;
  y: number;
  size: number;
  step: number;
}

const VIEW_W = 1600;
const VIEW_H = 1000;
const SWAP_INTERVAL = 2200;

// 6 матриц расставлены по всему периметру и в нижних свободных зонах под сайдбарами
const MATRICES: MatrixConfig[] = [
  { id: 0, x: 42, y: 110, size: 4, step: 34 },
  { id: 1, x: 56, y: 630, size: 5, step: 34 },
  { id: 2, x: 260, y: 740, size: 4, step: 34 },
  { id: 3, x: 1410, y: 120, size: 4, step: 34 },
  { id: 4, x: 1380, y: 610, size: 5, step: 34 },
  { id: 5, x: 1190, y: 740, size: 4, step: 34 },
];

function randomPermutation(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const perms = ref<number[][]>(MATRICES.map((m) => randomPermutation(m.size)));
const activeMatrices = ref<Record<number, [number, number]>>({});

let timer = 0;
let clearTimer = 0;

function swapInMatrix(mIdx: number, nextPerms: number[][]): [number, number] {
  const n = MATRICES[mIdx].size;
  const r1 = Math.floor(Math.random() * n);
  let r2 = Math.floor(Math.random() * (n - 1));
  if (r2 >= r1) r2 += 1;

  const tmp = nextPerms[mIdx][r1];
  nextPerms[mIdx][r1] = nextPerms[mIdx][r2];
  nextPerms[mIdx][r2] = tmp;
  return [r1, r2];
}

function stepSwap() {
  window.clearTimeout(timer);
  window.clearTimeout(clearTimer);

  if (!motionAllowed() || document.hidden) {
    timer = window.setTimeout(stepSwap, 1500);
    return;
  }

  // Меняем перестановку сразу в двух матрицах (одной слева, одной справа)
  const leftIdx = Math.floor(Math.random() * 3);
  const rightIdx = 3 + Math.floor(Math.random() * 3);

  const nextPerms = perms.value.map((p) => [...p]);
  const leftRows = swapInMatrix(leftIdx, nextPerms);
  const rightRows = swapInMatrix(rightIdx, nextPerms);

  perms.value = nextPerms;
  activeMatrices.value = {
    [leftIdx]: leftRows,
    [rightIdx]: rightRows,
  };

  clearTimer = window.setTimeout(() => {
    activeMatrices.value = {};
  }, 1150);

  timer = window.setTimeout(stepSwap, SWAP_INTERVAL);
}

function isSwapped(mIdx: number, row: number): boolean {
  const pair = activeMatrices.value[mIdx];
  if (!pair) return false;
  return pair[0] === row || pair[1] === row;
}

function rookPolyline(mIdx: number, step: number): string {
  return perms.value[mIdx].map((col, row) => `${col * step},${row * step}`).join(" ");
}

onMounted(() => {
  timer = window.setTimeout(stepSwap, 600);
});

onBeforeUnmount(() => {
  window.clearTimeout(timer);
  window.clearTimeout(clearTimer);
});
</script>

<template>
  <div class="comb-perm" aria-hidden="true">
    <svg
      class="comb-perm__svg"
      :viewBox="`0 0 ${VIEW_W} ${VIEW_H}`"
      preserveAspectRatio="xMidYMid slice"
    >
      <g
        v-for="(matrix, mIdx) in MATRICES"
        :key="matrix.id"
        :transform="`translate(${matrix.x}, ${matrix.y})`"
      >
        <!-- Сетка линий матрицы -->
        <line
          v-for="r in matrix.size"
          :key="'r-' + r"
          class="comb-perm__line"
          :class="{ 'comb-perm__line--active': isSwapped(mIdx, r - 1) }"
          :x1="0"
          :y1="(r - 1) * matrix.step"
          :x2="(matrix.size - 1) * matrix.step"
          :y2="(r - 1) * matrix.step"
        />
        <line
          v-for="c in matrix.size"
          :key="'c-' + c"
          class="comb-perm__line"
          :x1="(c - 1) * matrix.step"
          :y1="0"
          :x2="(c - 1) * matrix.step"
          :y2="(matrix.size - 1) * matrix.step"
        />

        <!-- Узлы-пересечения -->
        <template v-for="r in matrix.size" :key="'dots-' + r">
          <circle
            v-for="c in matrix.size"
            :key="`${r}-${c}`"
            class="comb-perm__dot"
            :cx="(c - 1) * matrix.step"
            :cy="(r - 1) * matrix.step"
            r="2.6"
          />
        </template>

        <!-- Ломаная траектория текущей перестановки -->
        <polyline class="comb-perm__chain" :points="rookPolyline(mIdx, matrix.step)" />

        <!-- Фишки перестановки (по одной в каждой строке) -->
        <g
          v-for="(col, row) in perms[mIdx]"
          :key="'rook-' + row"
          class="comb-perm__piece"
          :class="{ 'comb-perm__piece--swapped': isSwapped(mIdx, row) }"
          :style="{
            transform: `translate(${col * matrix.step}px, ${row * matrix.step}px)`,
          }"
        >
          <circle class="comb-perm__halo" r="13" />
          <circle class="comb-perm__stone" r="6.5" />
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.comb-perm {
  position: fixed;
  top: var(--header-height);
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  pointer-events: none;
  animation: perm-in 1s var(--ease-out) backwards;
}

.comb-perm__svg {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0.92;
  mask-image: radial-gradient(ellipse at 50% 42%, rgb(0 0 0 / 26%) 28%, black 72%);
}

.comb-perm__line {
  stroke: color-mix(in srgb, var(--color-accent) 22%, var(--color-border));
  stroke-width: 1.4;
  transition:
    stroke 360ms var(--ease-out),
    stroke-width 360ms var(--ease-out);
}

.comb-perm__line--active {
  stroke: var(--color-accent);
  stroke-width: 2;
}

.comb-perm__dot {
  fill: var(--color-text-muted);
  opacity: 0.45;
}

.comb-perm__chain {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 1.6;
  stroke-dasharray: 4 4;
  opacity: 0.5;
}

.comb-perm__piece {
  transition: transform 760ms var(--ease-spring);
}

.comb-perm__halo {
  fill: color-mix(in srgb, var(--color-accent) 22%, transparent);
  transition:
    fill 320ms var(--ease-out),
    transform 320ms var(--ease-spring);
}

.comb-perm__stone {
  fill: var(--color-surface);
  stroke: var(--color-accent);
  stroke-width: 2.4;
  transition: stroke 320ms var(--ease-out);
}

.comb-perm__piece--swapped .comb-perm__halo {
  fill: color-mix(in srgb, var(--color-accent-secondary) 32%, transparent);
  transform: scale(1.3);
}

.comb-perm__piece--swapped .comb-perm__stone {
  stroke: var(--color-accent-secondary);
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--color-accent-secondary) 60%, transparent));
}

@keyframes perm-in {
  from {
    opacity: 0;
  }
}
</style>
