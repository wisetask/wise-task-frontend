<script setup lang="ts">
import { computed } from "vue";
import type { AlgorithmInfo } from "../../lib/catalog";

const props = defineProps<{ info: AlgorithmInfo }>();

const items = computed(() => Object.entries(props.info.legend).filter(([, text]) => text !== ""));
</script>

<template>
  <ul class="legend" aria-label="Обозначения">
    <li v-for="[kind, text] in items" :key="kind" class="legend__item">
      <span class="legend__swatch" :class="'legend__swatch--' + kind" aria-hidden="true" />
      {{ text }}
    </li>
  </ul>
</template>

<style scoped src="./StepLegend.css"></style>
