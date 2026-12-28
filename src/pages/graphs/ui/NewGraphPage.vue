<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useRouter } from "vue-router";
import { createEmptyGraph, graphFromFileText, toGraphInput } from "@/entities/graph";
import type { Graph } from "@/entities/graph";
import { apolloClient } from "@/shared/api";
import { createId } from "@/shared/lib/createId";
import {
  UiBackLink,
  UiButton,
  UiCheckbox,
  UiSegmented,
  UiTextField,
  type UiSegmentedOption,
} from "@/shared/ui";
import { GraphEditor } from "@/widgets/graph-editor";
import {
  CreateLibraryGraph,
  GenerateLibraryGraph,
  generationError,
  MAX_GENERATED_VERTICES,
  readLibraryGraphStructure,
} from "@/widgets/graph-library";

const modes: UiSegmentedOption[] = [
  { value: "draw", label: "Нарисовать" },
  { value: "generate", label: "Сгенерировать" },
];
const router = useRouter();
const mode = ref("draw");
const graph = ref(createEmptyGraph(false));
const graphId = createId();
const editor = ref<InstanceType<typeof GraphEditor> | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);
const vertices = ref<number | string>(8);
const edges = ref<number | string>(12);
const directed = ref(false);
const busy = ref(false);
const error = ref("");
const fileWarning = ref("");
const name = computed({
  get: () => graph.value.name,
  set: (value: string) => {
    graph.value = Object.assign({}, graph.value, { name: value });
  },
});

function setMode(value: string) {
  mode.value = value;
  error.value = "";
}

async function replaceGraph(value: Graph) {
  if (editor.value !== null) {
    editor.value.replaceGraph(value);
  } else {
    graph.value = value;
  }
  await nextTick();
  editor.value?.fitView();
}

async function importFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || busy.value) {
    return;
  }
  busy.value = true;
  error.value = "";
  fileWarning.value = "";
  try {
    const result = graphFromFileText(await file.text());
    if (!result.ok) {
      error.value = result.error;
      return;
    }
    await replaceGraph(result.graph);
    if (result.skippedEdges > 0) {
      fileWarning.value = "Пропущено рёбер: " + result.skippedEdges + ".";
    }
  } catch {
    error.value = "Не получилось прочитать файл.";
  } finally {
    busy.value = false;
  }
}

async function generate() {
  if (busy.value) {
    return;
  }
  const vertexCount = Number(vertices.value);
  let edgeCount = NaN;
  if (edges.value !== "") {
    edgeCount = Number(edges.value);
  }
  error.value = generationError(vertexCount, edgeCount, directed.value);
  if (error.value !== "") {
    return;
  }
  busy.value = true;
  fileWarning.value = "";
  try {
    const result = await apolloClient.mutate({
      mutation: GenerateLibraryGraph,
      variables: {
        request: {
          vertexCount: vertexCount,
          edgeCount: edgeCount,
          isDirect: directed.value,
          isSaved: false,
        },
      },
    });
    const generated = result.data?.generateGraph;
    if (!generated) {
      error.value = "Сервер не вернул граф.";
      return;
    }
    const imported = readLibraryGraphStructure(generated);
    await replaceGraph(Object.assign({}, imported, { name: graph.value.name }));
  } catch {
    error.value = "Не получилось сгенерировать граф.";
  } finally {
    busy.value = false;
  }
}

async function save() {
  if (busy.value || graph.value.vertices.length === 0) {
    return;
  }
  if (name.value.trim() === "") {
    error.value = "Введите название графа — без него граф не попадёт в библиотеку.";
    return;
  }
  busy.value = true;
  error.value = "";
  try {
    const input = toGraphInput(
      Object.assign({}, graph.value, { name: name.value.trim() }),
      graphId,
    );
    const result = await apolloClient.mutate({
      mutation: CreateLibraryGraph,
      variables: { graph: input },
    });
    const id = result.data?.createGraph?.id;
    if (!id) {
      error.value = "Сервер не вернул идентификатор графа.";
      return;
    }
    await router.push({ name: "graph", params: { id: id } });
  } catch {
    error.value = "Не получилось сохранить граф.";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="new-graph">
    <UiBackLink :to="{ name: 'graphs' }">Библиотека графов</UiBackLink>
    <h1>Новый граф</h1>
    <UiSegmented
      :model-value="mode"
      :options="modes"
      label="Способ создания"
      :disabled="busy"
      @update:model-value="setMode"
    />
    <form
      v-if="mode === 'generate'"
      class="new-graph__controls"
      novalidate
      @submit.prevent="generate"
    >
      <label class="new-graph__number">
        Число вершин
        <input
          v-model="vertices"
          type="number"
          min="1"
          :max="MAX_GENERATED_VERTICES"
          :disabled="busy"
        />
      </label>
      <label class="new-graph__number">
        Число рёбер
        <input v-model="edges" type="number" min="0" :disabled="busy" />
      </label>
      <UiCheckbox v-model="directed" label="Ориентированный" :disabled="busy" />
      <UiButton type="submit" :disabled="busy">Сгенерировать</UiButton>
    </form>
    <div class="new-graph__controls">
      <UiTextField v-model="name" label="Название" :disabled="busy" required />
      <UiButton v-if="mode === 'draw'" :disabled="busy" @click="fileInput?.click()">
        Загрузить из файла
      </UiButton>
      <input
        ref="fileInput"
        type="file"
        accept=".json,application/json"
        hidden
        @change="importFile"
      />
      <UiButton variant="primary" :disabled="busy || !graph.vertices.length" @click="save">
        Сохранить
      </UiButton>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="fileWarning" role="status">{{ fileWarning }}</p>
    <GraphEditor ref="editor" v-model:graph="graph" class="new-graph__editor" :readonly="busy" />
  </main>
</template>

<style scoped>
.new-graph {
  width: 100%;
  margin-inline: auto;
  padding: var(--space-6);
}

.new-graph__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-4);
  margin-block: var(--space-4);
}

.new-graph__editor {
  min-height: max(34rem, calc(100dvh - 16rem));
}

.new-graph__number {
  display: grid;
  gap: var(--space-1);
}

.new-graph__number input {
  min-height: 2.5rem;
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}
</style>
