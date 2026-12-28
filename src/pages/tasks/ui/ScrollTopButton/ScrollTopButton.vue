<script setup lang="ts">
defineProps<{ shown: boolean }>();
const emit = defineEmits<{ click: [] }>();
</script>

<template>
  <Transition name="pop">
    <button
      v-if="shown"
      type="button"
      class="scroll-top"
      title="Наверх"
      aria-label="Наверх"
      @click="emit('click')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19 V5 M6 11 L12 5 L18 11" />
      </svg>
    </button>
  </Transition>
</template>

<style scoped src="../pop.css"></style>
<style scoped src="./ScrollTopButton.css"></style>
