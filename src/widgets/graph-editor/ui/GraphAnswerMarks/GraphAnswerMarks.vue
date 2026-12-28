<script setup lang="ts">
import { computed } from "vue";
import type { Vertex } from "@/entities/graph";
import type { CanvasAnswer } from "../../lib/canvasAnswer";
import { VERTEX_RADIUS, type EdgeShape } from "../../lib/geometry";

const props = defineProps<{ answer: CanvasAnswer; vertices: Vertex[]; edges: EdgeShape[] }>();

const markedVertices = computed(() =>
  props.answer.kind === "vertex"
    ? props.vertices.filter((vertex) => props.answer.marks[vertex.id] !== undefined)
    : [],
);
const markedEdges = computed(() =>
  props.answer.kind === "edge"
    ? props.edges.filter((edge) => props.answer.marks[edge.id] !== undefined)
    : [],
);
</script>

<template>
  <g class="answer-marks">
    <path
      v-for="edge in markedEdges"
      :key="edge.id + answer.marks[edge.id]"
      :d="edge.path"
      class="answer-marks__edge"
      :class="'answer-marks__edge--' + answer.marks[edge.id]"
    />
    <circle
      v-for="vertex in markedVertices"
      :key="vertex.id + answer.marks[vertex.id]"
      :cx="vertex.x"
      :cy="vertex.y"
      :r="VERTEX_RADIUS + 7"
      class="answer-marks__vertex"
      :class="'answer-marks__vertex--' + answer.marks[vertex.id]"
    />
  </g>
</template>

<style scoped src="./GraphAnswerMarks.css"></style>
