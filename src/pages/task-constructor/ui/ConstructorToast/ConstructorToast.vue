<script setup lang="ts">
import type { Toast } from "../../model/useToast";

defineProps<{ toast: Toast }>();
const emit = defineEmits<{ action: []; close: [] }>();
</script>

<template>
  <div class="constructor__toast" role="status">
    <span>{{ toast.text }}</span>
    <button
      v-if="toast.actionText !== ''"
      type="button"
      class="constructor__toast-action"
      @click="emit('action')"
    >
      {{ toast.actionText }}
    </button>
    <button
      type="button"
      class="constructor__toast-close"
      aria-label="Скрыть"
      @click="emit('close')"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 4 L12 12 M12 4 L4 12" />
      </svg>
    </button>
  </div>
</template>

<style scoped src="./ConstructorToast.css"></style>
