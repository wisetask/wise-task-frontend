<script setup lang="ts">
import { staggerDelay } from "@/shared/lib/stagger";

const CARDS = 5;
</script>

<template>
  <ul aria-label="Загружаю задачи">
    <li
      v-for="card in CARDS"
      :key="card"
      class="task-skeleton"
      :style="{ animationDelay: staggerDelay(card - 1, 30) }"
    >
      <span class="task-skeleton__line task-skeleton__line--short" />
      <span class="task-skeleton__line task-skeleton__line--title" />
      <span class="task-skeleton__line" />
    </li>
  </ul>
</template>

<style scoped src="./TaskSkeletons.css"></style>
