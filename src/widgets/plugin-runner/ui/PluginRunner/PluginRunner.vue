<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import type { Graph } from "@/entities/graph";
import type { GraphType, PluginType } from "@/features/task-conditions";
import { UiButton, UiCheckbox } from "@/shared/ui";
import { GraphEditor, type EditorTool } from "@/widgets/graph-editor";
import {
  graphTitles,
  hasEmptyGraph,
  runnerRules,
  startGraphs,
  turnGraphs,
  withLoadedGraph,
} from "../../lib/runnerGraphs";
import { loadedText, readGraphFile } from "../../lib/runnerFile";
import { useRunPlugin } from "../../model/useRunPlugin";

const props = defineProps<{
  pluginId: string;
  pluginType: PluginType;
  graphType: GraphType;
}>();

const titles = graphTitles(props.pluginType);
const rules = runnerRules(props.graphType);
const graphs = ref<Graph[]>(startGraphs(props.pluginType, props.graphType));
const startTools: EditorTool[] = [];
for (let index = 0; index < titles.length; index += 1) {
  startTools.push("vertex");
}
const tools = ref<EditorTool[]>(startTools);
const { answer, errorText, running, run, reset } = useRunPlugin();

const isEmpty = computed(() => hasEmptyGraph(graphs.value));
const isDirected = computed(() => graphs.value[0].isDirected);
const expanded = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const fileIndex = ref(0);
const fileNote = ref("");
const fileNoteIsError = ref(false);
const editors: (InstanceType<typeof GraphEditor> | null)[] = [];

function rememberEditor(index: number, element: unknown) {
  editors[index] = element as InstanceType<typeof GraphEditor> | null;
}

function chooseFile(index: number) {
  fileIndex.value = index;
  if (fileInput.value !== null) {
    fileInput.value.click();
  }
}

async function onFileChosen(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files !== null ? input.files[0] : undefined;
  input.value = "";
  if (file !== undefined) {
    await loadFile(fileIndex.value, file);
  }
}

async function loadFile(index: number, file: File) {
  const result = await readGraphFile(file);
  if (!result.ok) {
    fileNote.value = result.error;
    fileNoteIsError.value = true;
    return;
  }
  const next = withLoadedGraph(graphs.value, index, result.graph, props.graphType);
  for (let i = 0; i < next.length; i += 1) {
    if (i !== index) {
      graphs.value[i] = next[i];
    }
  }
  const editor = editors[index];
  if (editor) {
    editor.replaceGraph(next[index]);
    await nextTick();
    editor.fitView();
  } else {
    graphs.value[index] = next[index];
  }
  reset();
  fileNote.value = loadedText(file.name, result.skippedEdges);
  fileNoteIsError.value = result.skippedEdges > 0;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    expanded.value = false;
  }
}

watch(expanded, (value) => {
  if (value) {
    window.addEventListener("keydown", onKeydown);
  } else {
    window.removeEventListener("keydown", onKeydown);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
});

function onDirectedChange(value: boolean) {
  graphs.value = turnGraphs(graphs.value, value);
  reset();
}

function onRun() {
  run(props.pluginId, props.pluginType, graphs.value);
}

function onClear() {
  graphs.value = turnGraphs(startGraphs(props.pluginType, props.graphType), isDirected.value);
  reset();
}
</script>

<template>
  <Teleport to="body" :disabled="!expanded">
    <div class="plugin-runner" :class="{ 'plugin-runner--expanded': expanded }">
      <div class="plugin-runner__top">
        <UiCheckbox
          v-if="graphType === 'ANY'"
          :model-value="isDirected"
          label="Ориентированный граф"
          @update:model-value="onDirectedChange"
        />
        <UiButton variant="ghost" class="plugin-runner__expand" @click="expanded = !expanded">
          {{ expanded ? "Свернуть" : "Развернуть" }}
        </UiButton>
      </div>
      <div class="plugin-runner__editors">
        <div v-for="(title, index) in titles" :key="title" class="plugin-runner__editor">
          <div class="plugin-runner__head">
            <span class="plugin-runner__label">{{ title }}</span>
            <button type="button" class="plugin-runner__file" @click="chooseFile(index)">
              Открыть файл
            </button>
          </div>
          <GraphEditor
            :ref="(element) => rememberEditor(index, element)"
            v-model:graph="graphs[index]"
            v-model:tool="tools[index]"
            class="plugin-runner__canvas"
            :rules="rules"
            :load-from-file="true"
            @drop-file="(file: File) => loadFile(index, file)"
            @update:graph="reset"
          />
        </div>
      </div>

      <div class="plugin-runner__actions">
        <UiButton variant="primary" :loading="running" :disabled="isEmpty" @click="onRun">
          Запустить
        </UiButton>
        <UiButton variant="ghost" :disabled="running" @click="onClear">Очистить</UiButton>
        <span v-if="isEmpty" class="plugin-runner__hint">
          {{ titles.length > 1 ? "Нарисуйте оба графа" : "Нарисуйте граф" }}, чтобы запустить
          плагин.
        </span>
      </div>

      <p
        v-if="answer !== null"
        class="plugin-runner__answer"
        :class="'plugin-runner__answer--' + answer.tone"
        role="status"
      >
        {{ answer.text }}
      </p>
      <p v-if="errorText !== ''" class="plugin-runner__error" role="alert">{{ errorText }}</p>
      <p
        v-if="fileNote !== ''"
        class="plugin-runner__note"
        :class="{ 'plugin-runner__note--error': fileNoteIsError }"
        role="status"
      >
        {{ fileNote }}
      </p>
      <input
        ref="fileInput"
        class="plugin-runner__input"
        type="file"
        accept=".json,application/json"
        @change="onFileChosen"
      />
    </div>
  </Teleport>
</template>

<style scoped src="./PluginRunner.css"></style>
