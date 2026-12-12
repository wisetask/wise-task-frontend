<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { motionAllowed } from "@/shared/lib/motion";
import { buildModularChords, gcd, integerResonance } from "../../lib/comb/stringArt";

const POINTS_COUNT = 160;
const MIN_K = 2;
const MAX_K = 12;
const K_SPEED = 0.018;
const STATIC_K = 2;

const rootEl = ref<HTMLElement | null>(null);
const canvasEl = ref<HTMLCanvasElement | null>(null);
const lively = computed(() => motionAllowed());

let rafId = 0;
let lastTime = 0;
let currentK = MIN_K;
let resizeObserver: ResizeObserver | null = null;

interface ThemeColors {
  accent: string;
  secondary: string;
}

function readThemeColors(): ThemeColors {
  const target = rootEl.value ?? document.documentElement;
  const styles = getComputedStyle(target);
  return {
    accent: styles.getPropertyValue("--color-accent").trim() || "#0d7a56",
    secondary: styles.getPropertyValue("--color-accent-secondary").trim() || "#d97706",
  };
}

// function drawBackdropGrid(
//   ctx: CanvasRenderingContext2D,
//   width: number,
//   height: number,
//   color: string,
// ) {
//   const step = 36;
//   ctx.save();
//   ctx.beginPath();
//   for (let x = (width % step) / 2; x <= width; x += step) {
//     ctx.moveTo(x, 0);
//     ctx.lineTo(x, height);
//   }
//   for (let y = (height % step) / 2; y <= height; y += step) {
//     ctx.moveTo(0, y);
//     ctx.lineTo(width, y);
//   }
//   ctx.strokeStyle = color;
//   ctx.globalAlpha = 0.055;
//   ctx.lineWidth = 1;
//   ctx.stroke();
//   ctx.restore();
// }

function drawStringLayer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  k: number,
  colors: ThemeColors,
  alphaScale = 1,
) {
  const resonance = integerResonance(k);
  const isBijection = resonance.strength > 0.3 && gcd(resonance.nearestInt, POINTS_COUNT) === 1;

  ctx.save();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = colors.accent;
  ctx.globalAlpha = 0.14 * alphaScale;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  const chords = buildModularChords(POINTS_COUNT, k, cx, cy, radius);
  ctx.beginPath();
  for (let i = 0; i < chords.length; i++) {
    const c = chords[i];
    ctx.moveTo(c.x1, c.y1);
    ctx.lineTo(c.x2, c.y2);
  }

  ctx.strokeStyle = isBijection ? colors.secondary : colors.accent;
  ctx.globalAlpha = (0.17 + resonance.strength * 0.08) * alphaScale;
  ctx.lineWidth = 0.95;
  ctx.stroke();

  ctx.restore();
}

function renderFrame(k: number) {
  const canvas = canvasEl.value;
  const root = rootEl.value;
  if (!canvas || !root) return;

  const rect = root.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const targetW = Math.round(width * dpr);
  const targetH = Math.round(height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const colors = readThemeColors();

  const mainRadius = Math.max(width, height) * 0.44;
  drawStringLayer(ctx, width * 0.52, height * 0.5, mainRadius, k, colors, 1);

  if (width >= 960) {
    const secondaryK = k + 1 > MAX_K ? MIN_K + (k + 1 - MAX_K) : k + 1;
    drawStringLayer(ctx, width * 0.52, height * 0.5, mainRadius * 0.72, secondaryK, colors, 0.55);
  }
}

function stopLoop() {
  if (rafId !== 0) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function tick(now: number) {
  if (!lively.value) {
    return;
  }
  if (document.hidden) {
    lastTime = now;
    rafId = window.requestAnimationFrame(tick);
    return;
  }

  if (lastTime > 0) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    const res = integerResonance(currentK);
    const speedFactor = 1 - res.strength * 0.6;
    currentK += dt * K_SPEED * speedFactor;
    if (currentK > MAX_K) {
      currentK = MIN_K;
    }
  }
  lastTime = now;

  renderFrame(currentK);
  rafId = window.requestAnimationFrame(tick);
}

function startLoop() {
  stopLoop();
  lastTime = performance.now();
  rafId = window.requestAnimationFrame(tick);
}

watch(lively, (allowed) => {
  if (allowed) {
    startLoop();
  } else {
    stopLoop();
    renderFrame(STATIC_K);
  }
});

onMounted(() => {
  if (rootEl.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      renderFrame(lively.value ? currentK : STATIC_K);
    });
    resizeObserver.observe(rootEl.value);
  }

  if (lively.value) {
    startLoop();
  } else {
    renderFrame(STATIC_K);
  }
});

onBeforeUnmount(() => {
  stopLoop();
  resizeObserver?.disconnect();
});
</script>

<template>
  <div ref="rootEl" class="string-art-backdrop" aria-hidden="true">
    <canvas ref="canvasEl" class="string-art-backdrop__canvas" />
  </div>
</template>

<style scoped>
.string-art-backdrop {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.9;
  mask-image: radial-gradient(ellipse at 52% 48%, rgb(0 0 0 / 34%) 22%, black 74%);
}

.string-art-backdrop__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
