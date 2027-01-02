<script setup lang="ts">
import { staggerDelay } from "@/shared/lib/stagger";

const CARDS = 4;
const DOTS = 5;
</script>

<template>
  <ul aria-label="Загружаю решения">
    <li
      v-for="card in CARDS"
      :key="card"
      class="solution-skeleton"
      :style="{ animationDelay: staggerDelay(card - 1, 40) }"
    >
      <span class="solution-skeleton__line solution-skeleton__line--short" />
      <span class="solution-skeleton__line solution-skeleton__line--title" />
      <span class="solution-skeleton__dots">
        <span v-for="dot in DOTS" :key="dot" />
      </span>
    </li>
  </ul>
</template>

<style scoped src="./SolutionSkeletons.css"></style>
