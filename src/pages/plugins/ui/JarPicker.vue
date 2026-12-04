<script setup lang="ts">
import { ref } from "vue";
import { isJarName, MAX_JAR_BYTES, sizeText, type PickedJar } from "../lib/pluginForm";
import { readJarAsBase64 } from "../lib/readJar";

const props = withDefaults(
  defineProps<{
    label: string;
    fileName?: string;
    fileSize?: number;
    error?: string;
  }>(),
  { fileName: "", fileSize: 0, error: "" },
);

const emit = defineEmits<{ pick: [jar: PickedJar] }>();

const input = ref<HTMLInputElement | null>(null);
const dragging = ref(false);
const readError = ref("");

async function take(file: File | undefined) {
  readError.value = "";
  if (file === undefined) {
    return;
  }
  if (!isJarName(file.name)) {
    readError.value = "Нужен файл с расширением .jar";
    return;
  }
  if (file.size > MAX_JAR_BYTES) {
    readError.value = "Файл больше 20 МБ";
    return;
  }
  try {
    const base64 = await readJarAsBase64(file);
    emit("pick", { base64: base64, name: file.name, size: file.size });
  } catch {
    readError.value = "Не получилось прочитать файл";
  }
}

function onChange(event: Event) {
  const target = event.target as HTMLInputElement;
  const files = target.files;
  take(files === null ? undefined : files[0]);
  target.value = "";
}

function onDrop(event: DragEvent) {
  dragging.value = false;
  const files = event.dataTransfer === null ? null : event.dataTransfer.files;
  take(files === null ? undefined : files[0]);
}

function open() {
  if (input.value !== null) {
    input.value.click();
  }
}
</script>

<template>
  <div class="jar">
    <span class="jar__label">{{ label }}</span>
    <button
      type="button"
      class="jar__zone"
      :class="{ 'jar__zone--drag': dragging, 'jar__zone--picked': props.fileName !== '' }"
      @click="open"
      @dragover.prevent="dragging = true"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 16 V4 M7 9 L12 4 L17 9" />
        <path d="M4 15 V19 H20 V15" />
      </svg>
      <span v-if="props.fileName === ''">Перетащите jar сюда или нажмите, чтобы выбрать</span>
      <span v-else>
        <strong>{{ props.fileName }}</strong> · {{ sizeText(props.fileSize) }} — заменить
      </span>
    </button>
    <input ref="input" class="jar__input" type="file" accept=".jar" @change="onChange" />
    <span v-if="readError !== '' || props.error !== ''" class="jar__error" role="alert">
      {{ readError !== "" ? readError : props.error }}
    </span>
  </div>
</template>

<style scoped>
.jar {
  display: grid;
  gap: var(--space-1);
}

.jar__label {
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.jar__zone {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 56px;
  padding: var(--space-2) var(--space-3);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}

.jar__zone:hover,
.jar__zone--drag {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
}

.jar__zone--picked {
  border-style: solid;
  color: var(--color-text);
}

.jar__zone:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.jar__zone svg {
  flex: none;
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.jar__input {
  display: none;
}

.jar__error {
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}
</style>
