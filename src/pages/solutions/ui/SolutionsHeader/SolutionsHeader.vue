<script setup lang="ts">
import { computed } from "vue";
import { motionAllowed } from "@/shared/lib/motion";
import { staggerDelay } from "@/shared/lib/stagger";

const POINTS = [
  { x: 14, y: 40 },
  { x: 52, y: 14 },
  { x: 90, y: 40 },
  { x: 128, y: 16 },
  { x: 164, y: 36 },
];
const ROUTE = "M14 40 L52 14 L90 40 L128 16 L164 36";

const lively = computed(() => motionAllowed());
</script>

<template>
  <header class="solutions-header">
    <div class="solutions-header__heading">
      <h1 class="solutions-header__title">Мои решения</h1>
      <p class="solutions-header__lead">
        Все попытки по задачам: что уже получилось и к чему стоит вернуться.
      </p>
    </div>
    <svg class="solutions-header__art" viewBox="0 0 178 54" aria-hidden="true">
      <path class="solutions-header__route" :d="ROUTE" pathLength="1" />
      <circle
        v-for="(point, index) in POINTS"
        :key="index"
        class="solutions-header__dot"
        :class="{ 'solutions-header__dot--ok': index === POINTS.length - 1 }"
        :cx="point.x"
        :cy="point.y"
        r="7"
        :style="{ animationDelay: staggerDelay(index, 120, 150) }"
      />
      <circle v-if="lively" class="solutions-header__token" r="3.5">
        <animateMotion
          :path="ROUTE"
          dur="3s"
          begin="0.8s"
          repeatCount="indefinite"
          keyPoints="0;1;1"
          keyTimes="0;0.7;1"
          calcMode="linear"
        />
      </circle>
    </svg>
  </header>
</template>

<style scoped src="./SolutionsHeader.css"></style>
