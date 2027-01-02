<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import { motionAllowed } from "@/shared/lib/motion";

interface DominoTile {
  x: number;
  y: number;
  w: number;
  h: number;
  delay: number;
  accent: boolean;
}

interface TilingRun {
  key: number;
  tiles: DominoTile[];
  duration: number;
}

const VIEW_W = 1600;
const VIEW_H = 1000;
const CELL = 36;
const COLS = Math.floor(VIEW_W / CELL);
const ROWS = Math.floor(VIEW_H / CELL);
const STEP_DELAY = 65;
const HOLD_TIME = 2400;
const FADE_TIME = 900;
const FIRST_RUN = 350;

const run = shallowRef<TilingRun | null>(null);
const fading = ref(false);
let runTimer = 0;
let fadeTimer = 0;
let runSeq = 0;

function tilePatch(c0: number, r0: number, w: number, h: number, baseDelay: number): DominoTile[] {
  const used: boolean[][] = Array.from({ length: h }, () => Array(w).fill(false));
  const raw: { c: number; r: number; horizontal: boolean }[] = [];

  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (used[r][c]) continue;
      const canH = c + 1 < w && !used[r][c + 1];
      const canV = r + 1 < h && !used[r + 1][c];
      if (!canH && !canV) continue;

      const horizontal = canH && canV ? Math.random() < 0.5 : canH;
      used[r][c] = true;
      if (horizontal) used[r][c + 1] = true;
      else used[r + 1][c] = true;
      raw.push({ c, r, horizontal });
    }
  }

  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }

  const inset = 2.5;
  return raw.map((item, idx) => ({
    x: (c0 + item.c) * CELL + inset,
    y: (r0 + item.r) * CELL + inset,
    w: (item.horizontal ? 2 : 1) * CELL - inset * 2,
    h: (item.horizontal ? 1 : 2) * CELL - inset * 2,
    delay: baseDelay + idx * STEP_DELAY,
    accent: idx === raw.length - 1 || (idx === Math.floor(raw.length / 2) && Math.random() < 0.5),
  }));
}

function buildTilingRun(): TilingRun {
  // Генерируем 2 области одновременно: одну в левой части экрана, другую в правой (ближе к низу/краю, где меньше карточек)
  const leftW = 6;
  const leftH = 8;
  const leftC = Math.floor(Math.random() * 3);
  const leftR = 12 + Math.floor(Math.random() * (ROWS - leftH - 13));

  const rightW = 6;
  const rightH = 8;
  const rightC = COLS - rightW - Math.floor(Math.random() * 3);
  const rightR = 11 + Math.floor(Math.random() * (ROWS - rightH - 12));

  const leftTiles = tilePatch(leftC, leftR, leftW, leftH, 0);
  const rightTiles = tilePatch(rightC, rightR, rightW, rightH, 180);
  const tiles = leftTiles.concat(rightTiles);

  const maxDelay = tiles.reduce((max, t) => Math.max(max, t.delay), 0);
  runSeq += 1;

  return {
    key: runSeq,
    tiles,
    duration: maxDelay + 420,
  };
}

function startRun() {
  window.clearTimeout(runTimer);
  window.clearTimeout(fadeTimer);

  if (!motionAllowed() || document.hidden) {
    run.value = null;
    runTimer = window.setTimeout(startRun, 1500);
    return;
  }

  const next = buildTilingRun();
  fading.value = false;
  run.value = next;

  fadeTimer = window.setTimeout(() => {
    fading.value = true;
  }, next.duration + HOLD_TIME);

  runTimer = window.setTimeout(startRun, next.duration + HOLD_TIME + FADE_TIME);
}

onMounted(() => {
  runTimer = window.setTimeout(startRun, FIRST_RUN);
});

onBeforeUnmount(() => {
  window.clearTimeout(runTimer);
  window.clearTimeout(fadeTimer);
});
</script>

<template>
  <div class="comb-domino" aria-hidden="true">
    <svg
      class="comb-domino__svg"
      :viewBox="`0 0 ${VIEW_W} ${VIEW_H}`"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="comb-domino-grid" :width="CELL" :height="CELL" patternUnits="userSpaceOnUse">
          <path :d="`M ${CELL} 0 L 0 0 0 ${CELL}`" fill="none" class="comb-domino__grid-line" />
        </pattern>
      </defs>

      <rect width="100%" height="100%" fill="url(#comb-domino-grid)" />

      <g
        v-if="run !== null"
        :key="run.key"
        class="comb-domino__run"
        :class="{ 'comb-domino__run--fading': fading }"
      >
        <rect
          v-for="(tile, index) in run.tiles"
          :key="index"
          class="comb-domino__tile"
          :class="{ 'comb-domino__tile--accent': tile.accent }"
          :x="tile.x"
          :y="tile.y"
          :width="tile.w"
          :height="tile.h"
          rx="6"
          :style="{ '--delay': tile.delay + 'ms' }"
        />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.comb-domino {
  position: fixed;
  top: var(--header-height);
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  pointer-events: none;
  animation: domino-in 1s var(--ease-out) backwards;
}

.comb-domino__svg {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0.9;
  mask-image: radial-gradient(ellipse at 50% 42%, rgb(0 0 0 / 28%) 28%, black 72%);
}

.comb-domino__grid-line {
  stroke: color-mix(in srgb, var(--color-accent) 18%, var(--color-border));
  stroke-width: 1.1;
  opacity: 0.75;
}

.comb-domino__run {
  transition: opacity 0.9s var(--ease-out);
}

.comb-domino__run--fading {
  opacity: 0;
}

.comb-domino__tile {
  fill: color-mix(in srgb, var(--color-accent) 18%, var(--color-surface));
  stroke: var(--color-accent);
  stroke-width: 1.8;
  opacity: 0.92;
  transform-box: fill-box;
  transform-origin: center;
  animation: domino-tile-in 420ms var(--ease-spring) var(--delay) backwards;
}

.comb-domino__tile--accent {
  fill: color-mix(in srgb, var(--color-accent-secondary) 24%, var(--color-surface));
  stroke: var(--color-accent-secondary);
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--color-accent-secondary) 45%, transparent));
}

@keyframes domino-in {
  from {
    opacity: 0;
  }
}

@keyframes domino-tile-in {
  from {
    opacity: 0;
    transform: scale(0.68);
  }
}
</style>
