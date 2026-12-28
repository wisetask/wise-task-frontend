<script setup lang="ts">
import { computed, ref } from "vue";
import { UiButton, UiMenuButton, type UiMenuItem } from "@/shared/ui";

const props = defineProps<{ editing: boolean; isOwnGraph: boolean; canUseLibrary: boolean }>();
const emit = defineEmits<{
  file: [file: File];
  sandbox: [];
  library: [];
  edit: [];
  example: [];
}>();

const fileInput = ref<HTMLInputElement | null>(null);

const sources = computed<UiMenuItem[]>(() => [
  { id: "file", label: "Из файла (.json)" },
  { id: "sandbox", label: "Из песочницы" },
  {
    id: "library",
    label: "Из библиотеки",
    hint: props.canUseLibrary ? undefined : "Нужно войти",
    disabled: !props.canUseLibrary,
  },
]);

function onSource(id: string) {
  if (id === "file") {
    fileInput.value?.click();
  } else if (id === "sandbox") {
    emit("sandbox");
  } else {
    emit("library");
  }
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (file !== undefined) {
    emit("file", file);
  }
}
</script>

<template>
  <div class="graph-actions">
    <UiButton v-if="isOwnGraph && !editing" size="sm" @click="emit('example')">
      Вернуть пример
    </UiButton>
    <UiMenuButton
      v-if="!editing"
      size="sm"
      label="Загрузить граф"
      :items="sources"
      @select="onSource"
    />
    <UiButton size="sm" :variant="editing ? 'primary' : 'secondary'" @click="emit('edit')">
      {{ editing ? "Готово — запустить" : "Изменить граф" }}
    </UiButton>
    <input
      ref="fileInput"
      class="graph-actions__file"
      type="file"
      accept=".json,application/json"
      aria-label="Файл с графом"
      tabindex="-1"
      @change="onFile"
    />
  </div>
</template>

<style scoped src="./GraphActions.css"></style>
