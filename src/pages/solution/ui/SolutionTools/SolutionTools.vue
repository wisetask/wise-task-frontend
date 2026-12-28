<script setup lang="ts">
import { RouterLink } from "vue-router";

defineProps<{ taskId: string; canCompare: boolean; canContinue: boolean; compact: boolean }>();
const emit = defineEmits<{ continue: [] }>();
const comparing = defineModel<boolean>("comparing", { required: true });
</script>

<template>
  <div class="solution-page__tools" :class="{ 'solution-page__tools--compact': compact }">
    <button
      v-if="canCompare"
      type="button"
      class="solution-page__tool"
      :class="{ 'solution-page__tool--on': comparing }"
      :aria-pressed="comparing"
      @click="comparing = !comparing"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4 V20 M17 4 V20 M4 8 H10 M14 16 H20" />
      </svg>
      Что я изменил
    </button>
    <button
      v-if="canContinue"
      type="button"
      class="solution-page__tool"
      aria-label="Продолжить с этого решения"
      @click="emit('continue')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12 H19 M13 6 L19 12 L13 18" />
      </svg>
      {{ compact ? "Продолжить" : "Продолжить с этого решения" }}
    </button>
    <RouterLink
      class="solution-page__tool solution-page__tool--main"
      :to="{ name: 'task', params: { id: taskId } }"
    >
      Решить заново
    </RouterLink>
  </div>
</template>

<style scoped src="./SolutionTools.css"></style>
