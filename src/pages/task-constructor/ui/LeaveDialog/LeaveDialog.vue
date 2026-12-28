<script setup lang="ts">
import { onMounted, ref } from "vue";

const emit = defineEmits<{ leave: []; stay: [] }>();
const stayButton = ref<HTMLButtonElement | null>(null);

onMounted(() => {
  stayButton.value?.focus();
});
</script>

<template>
  <div
    class="constructor__toast"
    role="alertdialog"
    aria-labelledby="constructor-leave-title"
    aria-describedby="constructor-leave-text"
    @keydown.esc="emit('stay')"
  >
    <span>
      <strong id="constructor-leave-title">Уйти без сохранения?</strong>
      <span id="constructor-leave-text"> Изменения задачи пропадут.</span>
    </span>
    <button type="button" class="constructor__toast-action" @click="emit('leave')">Уйти</button>
    <button ref="stayButton" type="button" class="constructor__toast-action" @click="emit('stay')">
      Остаться
    </button>
  </div>
</template>

<style scoped src="./LeaveDialog.css"></style>
