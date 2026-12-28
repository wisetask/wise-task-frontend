<script setup lang="ts">
defineProps<{ title: string }>();
const checked = defineModel<boolean>({ required: true });
</script>

<template>
  <label class="constructor__switch">
    <input v-model="checked" type="checkbox" class="constructor__switch-input" />
    <span class="constructor__switch-track" aria-hidden="true">
      <span class="constructor__switch-thumb" />
    </span>
    <span class="constructor__switch-text">
      <span class="constructor__switch-title">{{ title }}</span>
      <span v-if="$slots.default" class="constructor__hint"><slot /></span>
    </span>
  </label>
</template>

<style scoped src="./DraftSwitch.css"></style>
