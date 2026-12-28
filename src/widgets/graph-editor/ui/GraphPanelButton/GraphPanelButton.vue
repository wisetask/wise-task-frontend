<script setup lang="ts">
defineProps<{ text: string }>();

const emit = defineEmits<{ open: [] }>();
</script>

<template>
  <button type="button" class="graph-panel-button" aria-expanded="false" @click="emit('open')">
    <svg class="graph-panel-button__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7 H14 M18 7 H20 M4 17 H8 M12 17 H20" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
    <span class="graph-panel-button__text">{{ text }}</span>
  </button>
</template>

<style scoped src="./GraphPanelButton.css"></style>
