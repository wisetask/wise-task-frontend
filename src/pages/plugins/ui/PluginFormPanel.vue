<script setup lang="ts">
import { computed, ref } from "vue";
import { UiButton, UiSegmented, UiTextArea, UiTextField } from "@/shared/ui";
import {
  emptyForm,
  formErrors,
  formFromPlugin,
  GRAPH_TYPE_OPTIONS,
  hasErrors,
  PLUGIN_TYPE_OPTIONS,
  toPluginInput,
  type AdminPlugin,
  type PickedJar,
  type PluginForm,
  type PluginInput,
} from "../lib/pluginForm";
import JarPicker from "./JarPicker.vue";

const props = defineProps<{
  plugin: AdminPlugin | null;
  saving: boolean;
  errorText: string;
}>();

const emit = defineEmits<{
  save: [input: PluginInput];
  cancel: [];
}>();

const form = ref<PluginForm>(props.plugin === null ? emptyForm() : formFromPlugin(props.plugin));
const tried = ref(false);

const errors = computed(() => formErrors(form.value));
const shown = computed(() => {
  if (tried.value) {
    return errors.value;
  }
  return { name: "", description: "", category: "", className: "", jar: "" };
});
const isNew = computed(() => props.plugin === null);

function onPick(jar: PickedJar) {
  form.value.jarBase64 = jar.base64;
  form.value.jarFileName = jar.name;
  form.value.jarSize = jar.size;
}

function onSubmit() {
  tried.value = true;
  if (hasErrors(errors.value)) {
    return;
  }
  emit("save", toPluginInput(form.value, props.plugin === null ? null : props.plugin.id));
}
</script>

<template>
  <form class="plugin-form" novalidate @submit.prevent="onSubmit">
    <div class="plugin-form__head">
      <h2 class="plugin-form__title">{{ isNew ? "Новый плагин" : "Заменить плагин" }}</h2>
      <p class="plugin-form__lead">
        {{
          isNew
            ? "Загрузите jar с классом, который реализует интерфейс из wise-task-library. Сервер сразу прогонит его на случайном графе. В конструкторе плагин сразу появится с меткой «Не одобрен», пока его не одобрит администратор."
            : "Сервер обновляет плагин только вместе с jar: загрузите файл и укажите класс заново. После замены плагин снова ждёт одобрения."
        }}
      </p>
    </div>

    <UiTextField v-model="form.name" label="Название" :error="shown.name" required />
    <UiTextArea
      v-model="form.description"
      label="Что проверяет"
      :rows="3"
      hint="Эту строку увидят авторы задач в конструкторе."
      :error="shown.description"
      required
    />
    <UiTextField
      v-model="form.category"
      label="Категория"
      placeholder="Например, Связность"
      :error="shown.category"
      required
    />

    <div class="plugin-form__field">
      <span class="plugin-form__label">Что возвращает</span>
      <UiSegmented v-model="form.pluginType" :options="PLUGIN_TYPE_OPTIONS" label="Тип плагина" />
    </div>
    <div class="plugin-form__field">
      <span class="plugin-form__label">Для каких графов</span>
      <UiSegmented v-model="form.graphType" :options="GRAPH_TYPE_OPTIONS" label="Тип графа" />
    </div>

    <UiTextField
      v-model="form.className"
      label="Полное имя класса"
      placeholder="ru.leti.wise.task.plugin.MyPlugin"
      hint="Класс внутри jar, который реализует интерфейс плагина."
      :error="shown.className"
      required
    />
    <JarPicker
      label="Jar-файл"
      :file-name="form.jarFileName"
      :file-size="form.jarSize"
      :error="shown.jar"
      @pick="onPick"
    />

    <p v-if="errorText !== ''" class="plugin-form__error" role="alert">{{ errorText }}</p>

    <div class="plugin-form__actions">
      <UiButton variant="primary" type="submit" :loading="saving">
        {{ isNew ? "Загрузить плагин" : "Заменить" }}
      </UiButton>
      <UiButton variant="ghost" :disabled="saving" @click="emit('cancel')">Отмена</UiButton>
      <span v-if="saving" class="plugin-form__wait">Сервер проверяет плагин на графе…</span>
    </div>
  </form>
</template>

<style scoped>
.plugin-form {
  display: grid;
  gap: var(--space-3);
}

.plugin-form__head {
  display: grid;
  gap: var(--space-1);
}

.plugin-form__title {
  margin: 0;
  font-size: var(--font-size-lg);
}

.plugin-form__lead {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.plugin-form__field {
  display: grid;
  gap: var(--space-1);
}

.plugin-form__label {
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.plugin-form__error {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--graph-red-fill);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.plugin-form__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.plugin-form__wait {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
