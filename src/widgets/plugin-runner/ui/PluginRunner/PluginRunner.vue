<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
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
} from "../../lib/runnerGraphs";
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
          <span class="plugin-runner__label">{{ title }}</span>
          <GraphEditor
            v-model:graph="graphs[index]"
            v-model:tool="tools[index]"
            class="plugin-runner__canvas"
            :rules="rules"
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
    </div>
  </Teleport>
</template>

<style scoped src="./PluginRunner.css"></style>
