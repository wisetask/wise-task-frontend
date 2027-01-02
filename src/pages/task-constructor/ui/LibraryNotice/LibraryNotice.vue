<script setup lang="ts">
import { UiButton } from "@/shared/ui";
import type { LibraryGraph } from "@/widgets/graph-library";

defineProps<{ pending: LibraryGraph | null; error: string }>();
const emit = defineEmits<{ accept: [item: LibraryGraph]; dismiss: []; retry: [] }>();
</script>

<template>
  <div
    v-if="pending !== null"
    class="constructor__notice constructor__library-notice"
    role="group"
    aria-label="Замена графа"
  >
    <span>Заменить граф в черновике?</span>
    <UiButton size="sm" variant="primary" @click="emit('accept', pending)"> Заменить </UiButton>
    <UiButton size="sm" @click="emit('dismiss')">Отмена</UiButton>
  </div>
  <div v-else-if="error" class="constructor__notice constructor__library-notice" role="alert">
    <span>{{ error }}</span>
    <UiButton size="sm" @click="emit('retry')">Повторить</UiButton>
    <UiButton size="sm" @click="emit('dismiss')">Закрыть</UiButton>
  </div>
</template>

<style scoped src="./LibraryNotice.css"></style>
