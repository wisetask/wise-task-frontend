<script setup lang="ts">
import { computed } from "vue";
import { motionAllowed } from "@/shared/lib/motion";
import { staggerDelay } from "@/shared/lib/stagger";
import TasksConstellation from "../TasksConstellation.vue";

defineProps<{ backdrops: boolean }>();

const NODES = [
  { x: 14, y: 40 },
  { x: 48, y: 14 },
  { x: 82, y: 38 },
  { x: 116, y: 14 },
  { x: 148, y: 36 },
];
const EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [1, 3],
];
const ROUTE = "M14 40 L48 14 L82 38 L116 14 L148 36 L116 14 L82 38 L48 14 Z";

const lively = computed(() => motionAllowed());

function edgePath([from, to]: number[]): string {
  return `M${NODES[from].x} ${NODES[from].y} L${NODES[to].x} ${NODES[to].y}`;
}
</script>

<template>
  <header class="tasks-header">
    <TasksConstellation v-if="backdrops" class="tasks-header__sky" />
    <div class="tasks-header__heading">
      <h1 class="tasks-header__title">Задачи</h1>
    </div>
    <div v-if="$slots.default" class="tasks-header__aside">
      <slot />
    </div>
    <svg v-else-if="backdrops" class="tasks-header__art" viewBox="0 0 162 54" aria-hidden="true">
      <path
        v-for="(edge, index) in EDGES"
        :key="'edge-' + index"
        class="tasks-header__edge"
        :d="edgePath(edge)"
        pathLength="1"
        :style="{ animationDelay: staggerDelay(index, 110, 260) }"
      />
      <circle
        v-for="(node, index) in NODES"
        :key="'node-' + index"
        class="tasks-header__node"
        :cx="node.x"
        :cy="node.y"
        r="6"
        :style="{ animationDelay: staggerDelay(index, 90, 120) }"
      />
      <circle v-if="lively" class="tasks-header__token" r="3.5">
        <animateMotion :path="ROUTE" dur="7s" begin="1.2s" repeatCount="indefinite" />
      </circle>
    </svg>
  </header>
</template>

<style scoped src="./TasksHeader.css"></style>
