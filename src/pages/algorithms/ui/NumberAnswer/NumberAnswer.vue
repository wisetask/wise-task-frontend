<script setup lang="ts">
import { computed, ref } from "vue";
import type { Choice } from "@/entities/graph";
import { UiButton, UiTextField } from "@/shared/ui";
import { readNumberAnswer } from "../../lib/numberAnswer";

const props = defineProps<{ choice: Choice }>();
const emit = defineEmits<{ answer: [value: string] }>();

const text = ref("");
const error = ref("");

const keyboard = computed(() =>
  props.choice.options.some((option) => option.label.startsWith("-")) ? "text" : "decimal",
);

function onSubmit() {
  const value = readNumberAnswer(text.value, props.choice.answers);
  error.value = value === null ? "Введите число" : "";
  if (value !== null) {
    emit("answer", value);
  }
}
</script>

<template>
  <form class="number-answer" novalidate @submit.prevent="onSubmit">
    <UiTextField
      v-model="text"
      class="number-answer__field"
      label="Ваш ответ"
      :inputmode="keyboard"
      :error="error"
    />
    <UiButton type="submit" variant="primary">Проверить</UiButton>
  </form>
</template>

<style scoped src="./NumberAnswer.css"></style>
