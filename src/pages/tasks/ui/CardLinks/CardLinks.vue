<script setup lang="ts">
import { staggerDelay } from "@/shared/lib/stagger";
import type { LinkPoint, LinkScene } from "../../model/useCardLinks";

defineProps<{ scene: LinkScene | null }>();

function lineEnds(points: LinkPoint[], [from, to]: number[]) {
  return { x1: points[from].x, y1: points[from].y, x2: points[to].x, y2: points[to].y };
}
</script>

<template>
  <svg
    v-if="scene !== null"
    :key="scene.key"
    class="card-links"
    :width="scene.width"
    :height="scene.height"
    aria-hidden="true"
  >
    <line
      v-for="(link, index) in scene.links"
      :key="'link-' + index"
      class="card-links__line"
      v-bind="lineEnds(scene.points, link)"
      pathLength="1"
      :style="{ animationDelay: staggerDelay(index, 70) }"
    />
    <circle
      v-for="(point, index) in scene.points"
      :key="'point-' + index"
      class="card-links__point"
      :cx="point.x"
      :cy="point.y"
      r="7"
      :style="{ animationDelay: staggerDelay(index, 70) }"
    />
  </svg>
  <Transition name="pop">
    <p v-if="scene !== null" class="card-links__secret" role="status">
      Г-Р-А-Ф: задачи взялись за руки
    </p>
  </Transition>
</template>

<style scoped src="../pop.css"></style>
<style scoped src="./CardLinks.css"></style>
