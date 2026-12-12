<script setup lang="ts">
import { computed } from "vue";
import { motionAllowed } from "@/shared/lib/motion";

const lively = computed(() => motionAllowed());
</script>

<template>
  <div class="comb-backdrop" :class="{ 'comb-backdrop--still': !lively }" aria-hidden="true">
    <svg class="comb-backdrop__svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <!-- генеративная комбинаторная графика (треугольник Паскаля, пути на решётке, разбиения) -->
      <defs>
        <pattern id="comb-lattice" width="64" height="64" patternUnits="userSpaceOnUse">
          <path
            d="M 64 0 L 0 0 0 64"
            fill="none"
            stroke="var(--color-accent)"
            stroke-width="1"
            stroke-opacity="0.18"
          />
          <circle cx="0" cy="0" r="2.5" fill="var(--color-accent)" fill-opacity="0.3" />
        </pattern>
      </defs>
      <rect width="1600" height="1000" fill="url(#comb-lattice)" />
    </svg>
  </div>
</template>

<style scoped>
.comb-backdrop {
  position: fixed;
  top: var(--header-height);
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.55;
  mask-image: radial-gradient(ellipse at 50% 35%, rgb(0 0 0 / 30%) 25%, black 75%);
}

.comb-backdrop__svg {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
