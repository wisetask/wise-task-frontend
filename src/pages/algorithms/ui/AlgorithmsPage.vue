<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { compareNames, setDirected, type Graph, type Trace } from "@/entities/graph";
import {
  UiButton,
  UiSegmented,
  UiSelect,
  type UiSegmentedOption,
  type UiSelectOption,
} from "@/shared/ui";
import { GraphCanvas, GraphEditor } from "@/widgets/graph-editor";
import {
  algorithmsInGroup,
  findAlgorithm,
  firstVertexId,
  GROUPS,
  type AlgorithmInfo,
} from "../lib/catalog";
import { usePlayer } from "../model/usePlayer";
import ChoicePrompt from "./ChoicePrompt.vue";
import PseudoCode from "./PseudoCode.vue";
import StepControls from "./StepControls.vue";
import StepState from "./StepState.vue";

const route = useRoute();
const router = useRouter();

const MODE_OPTIONS: UiSegmentedOption[] = [
  { value: "watch", label: "Смотреть" },
  { value: "try", label: "Сделай сам" },
];

const DIRECTION_OPTIONS: UiSegmentedOption[] = [
  { value: "undirected", label: "Неориентированный" },
  { value: "directed", label: "Ориентированный" },
];

function idFromRoute(): string {
  const value = route.query.a;
  return typeof value === "string" ? value : "";
}

const info = ref<AlgorithmInfo>(findAlgorithm(idFromRoute()));
const graph = ref<Graph>(info.value.example());
const startId = ref(firstVertexId(graph.value));
const editing = ref(false);
const canvasKey = ref(0);
const customGraph = ref(false);

const trace = computed<Trace>(() => {
  if (editing.value) {
    return { steps: [], error: "" };
  }
  return info.value.run(graph.value, startId.value);
});

const steps = computed(() => trace.value.steps);
const player = usePlayer(steps);

const startOptions = computed(() => {
  const vertices = graph.value.vertices.slice();
  vertices.sort((first, second) => compareNames(first.label, second.label));
  const options: UiSelectOption[] = [];
  for (const vertex of vertices) {
    options.push({ value: vertex.id, label: "Вершина " + vertex.label });
  }
  return options;
});

const direction = computed({
  get: () => (graph.value.isDirected ? "directed" : "undirected"),
  set: (value: string) => {
    graph.value = setDirected(graph.value, value === "directed");
    customGraph.value = true;
  },
});

const legend = computed(() => {
  const items: { kind: string; text: string }[] = [];
  const parts = info.value.legend;
  if (parts.current !== "") {
    items.push({ kind: "current", text: parts.current });
  }
  if (parts.frontier !== "") {
    items.push({ kind: "frontier", text: parts.frontier });
  }
  if (parts.visited !== "") {
    items.push({ kind: "visited", text: parts.visited });
  }
  if (parts.tree !== "") {
    items.push({ kind: "tree", text: parts.tree });
  }
  if (parts.labels !== "") {
    items.push({ kind: "labels", text: parts.labels });
  }
  return items;
});

function chooseAlgorithm(next: AlgorithmInfo) {
  if (next.id === info.value.id) {
    return;
  }
  info.value = next;
  router.replace({ query: { a: next.id } });
  editing.value = false;
  if (!customGraph.value) {
    loadExample();
  }
}

function loadExample() {
  graph.value = info.value.example();
  startId.value = firstVertexId(graph.value);
  customGraph.value = false;
  canvasKey.value = canvasKey.value + 1;
}

function toggleEditing() {
  if (editing.value) {
    editing.value = false;
    canvasKey.value = canvasKey.value + 1;
    return;
  }
  player.stop();
  editing.value = true;
  customGraph.value = true;
}

watch(graph, () => {
  let found = false;
  for (const vertex of graph.value.vertices) {
    if (vertex.id === startId.value) {
      found = true;
    }
  }
  if (!found) {
    startId.value = firstVertexId(graph.value);
  }
});

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

const details = ref<HTMLDetailsElement | null>(null);

function closeDetails() {
  if (details.value !== null) {
    details.value.open = false;
  }
}

function onPointerDown(event: PointerEvent) {
  if (
    details.value !== null &&
    event.target instanceof Node &&
    !details.value.contains(event.target)
  ) {
    closeDetails();
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    closeDetails();
    return;
  }
  if (editing.value || isTyping(event.target) || event.ctrlKey || event.metaKey) {
    return;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    player.stop();
    player.next();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    player.back();
  } else if (event.key === " ") {
    if (event.target instanceof HTMLButtonElement) {
      return;
    }
    event.preventDefault();
    player.toggle();
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("pointerdown", onPointerDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  window.removeEventListener("pointerdown", onPointerDown);
});
</script>

<template>
  <main class="algos">
    <header class="algos__head">
      <h1 class="algos__title">Алгоритмы на графах</h1>
      <p class="algos__lead">
        Смотрите, как работает алгоритм, шаг за шагом — или попробуйте сами угадать его следующий
        ход. Граф можно поменять на свой.
      </p>
    </header>

    <div class="algos__layout" :class="{ 'algos__layout--editing': editing }">
      <nav class="algos__list" aria-label="Алгоритмы">
        <div v-for="group in GROUPS" :key="group" class="algos__group">
          <h2 class="algos__group-title">{{ group }}</h2>
          <button
            v-for="item in algorithmsInGroup(group)"
            :key="item.id"
            type="button"
            class="algos__item"
            :class="{ 'algos__item--active': item.id === info.id }"
            :aria-current="item.id === info.id ? 'page' : undefined"
            @click="chooseAlgorithm(item)"
          >
            <span class="algos__item-title">{{ item.title }}</span>
          </button>
        </div>
      </nav>

      <section class="algos__stage" aria-labelledby="algorithm-title">
        <Transition name="algos-swap" mode="out-in">
          <div :key="info.id" class="algos__intro">
            <div class="algos__intro-top">
              <h2 id="algorithm-title" class="algos__name">{{ info.title }}</h2>
              <span class="algos__cost">Сложность: {{ info.cost }}</span>
              <details ref="details" class="algos__details">
                <summary class="algos__details-button">Описание алгоритма</summary>
                <p class="algos__about">{{ info.about }}</p>
              </details>
            </div>
          </div>
        </Transition>

        <div class="algos__settings">
          <UiSelect
            v-if="info.needsStart && !editing && startOptions.length > 0"
            v-model="startId"
            class="algos__start"
            label="Начать с"
            :options="startOptions"
          />
          <UiSegmented
            v-if="!editing"
            v-model="player.mode.value"
            :options="MODE_OPTIONS"
            label="Режим"
          />
          <div class="algos__graph-actions">
            <UiButton size="sm" :variant="editing ? 'primary' : 'secondary'" @click="toggleEditing">
              {{ editing ? "Готово — запустить" : "Изменить граф" }}
            </UiButton>
            <UiButton v-if="customGraph && !editing" size="sm" variant="ghost" @click="loadExample">
              Вернуть пример
            </UiButton>
          </div>
        </div>

        <div class="algos__canvas" :class="{ 'algos__canvas--editing': editing }">
          <GraphEditor v-if="editing" v-model:graph="graph" class="algos__editor" analysis />
          <GraphCanvas
            v-else
            :key="canvasKey"
            :graph="graph"
            readonly
            :algorithm-step="player.step.value"
          />
          <Transition name="algos-fade">
            <div v-if="!editing && trace.error !== ''" class="algos__error" role="alert">
              <p>{{ trace.error }}</p>
              <div class="algos__error-actions">
                <UiSegmented
                  v-if="info.id === 'topological'"
                  v-model="direction"
                  :options="DIRECTION_OPTIONS"
                  label="Вид графа"
                />
                <UiButton size="sm" @click="loadExample">Взять пример</UiButton>
              </div>
            </div>
          </Transition>
        </div>

        <ul v-if="!editing" class="algos__legend" aria-label="Обозначения">
          <li v-for="item in legend" :key="item.kind" class="algos__legend-item">
            <span class="algos__swatch" :class="'algos__swatch--' + item.kind" aria-hidden="true" />
            {{ item.text }}
          </li>
        </ul>
        <p v-else class="algos__edit-hint">
          Нарисуйте свой граф: инструменты слева, веса рёбер — справа после клика по ребру. Потом
          нажмите «Готово — запустить».
        </p>

        <Transition name="algos-fade" mode="out-in">
          <ChoicePrompt
            v-if="player.pending.value !== null"
            :key="player.index.value"
            :choice="player.pending.value"
            :picked="player.picked.value"
            :answered="player.answered.value"
            :continue-in="player.continueIn.value"
            @pick="player.pick"
            @submit="player.submit"
            @reveal="player.reveal"
            @next="player.continueNow"
          />
        </Transition>

        <StepControls
          v-if="!editing && steps.length > 0"
          v-model:speed="player.speed.value"
          :index="player.index.value"
          :count="steps.length"
          :playing="player.playing.value"
          :waiting="player.pending.value !== null && !player.answered.value"
          @back="player.back"
          @next="player.next"
          @toggle="player.toggle"
          @restart="player.restart"
          @jump="player.jump"
        />
      </section>

      <aside v-if="!editing && player.step.value !== null" class="algos__side">
        <StepState
          :step="player.step.value"
          :index="player.index.value"
          :result-title="info.resultTitle"
        />
        <PseudoCode :lines="info.lines" :active="player.step.value.line" />
      </aside>
    </div>
  </main>
</template>

<style scoped>
.algos {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 96rem;
  margin: 0 auto;
  padding: var(--space-5) var(--space-4) var(--space-6);
}

.algos__head {
  display: grid;
  gap: var(--space-1);
}

.algos__title {
  margin: 0;
  font-size: var(--font-size-xl);
}

.algos__lead {
  max-width: 70ch;
  margin: 0;
  color: var(--color-text-muted);
}

.algos__layout {
  display: grid;
  grid-template-columns: 15rem minmax(0, 1fr) 22rem;
  gap: var(--space-4);
  align-items: start;
}

.algos__layout--editing {
  grid-template-columns: 15rem minmax(0, 1fr);
}

.algos__list,
.algos__stage,
.algos__side {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.algos__list {
  gap: var(--space-4);
}

.algos__group {
  display: grid;
  gap: 4px;
}

.algos__group-title {
  margin: 0 0 2px;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.algos__item {
  position: relative;
  display: grid;
  gap: 2px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: none;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 200ms var(--ease-out),
    border-color 200ms var(--ease-out),
    transform 160ms var(--ease-out);
}

.algos__item::before {
  content: "";
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: 0;
  width: 3px;
  border-radius: 999px;
  background: var(--color-accent);
  transform: scaleY(0);
  transition: transform 260ms var(--ease-spring);
}

.algos__item:hover {
  background: var(--color-surface-muted);
}

.algos__item--active {
  border-color: color-mix(in srgb, var(--color-accent) 35%, transparent);
  background: var(--color-accent-muted);
}

.algos__item--active::before {
  transform: scaleY(1);
}

.algos__item:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.algos__item-title {
  font-weight: 600;
}

.algos__intro {
  display: grid;
  gap: var(--space-1);
}

.algos__intro-top {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-3);
}

.algos__name {
  margin: 0;
  font-size: var(--font-size-lg);
}

.algos__cost {
  padding: 1px var(--space-2);
  border-radius: 999px;
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.algos__details {
  position: relative;
}

.algos__details-button {
  padding: 2px var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-accent);
  font-size: var(--font-size-sm);
  cursor: pointer;
  list-style: none;
}

.algos__details-button::-webkit-details-marker {
  display: none;
}

.algos__details-button:hover,
.algos__details[open] .algos__details-button {
  background: var(--color-accent-muted);
}

.algos__details-button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.algos__about {
  position: absolute;
  top: calc(100% + var(--space-2));
  left: 0;
  z-index: 5;
  width: min(480px, 80vw);
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  color: var(--color-text);
  line-height: 1.55;
}

.algos__settings {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-3);
}

.algos__start {
  width: 11rem;
}

.algos__graph-actions {
  display: flex;
  gap: var(--space-2);
  margin-left: auto;
}

.algos__canvas {
  position: relative;
  height: 26rem;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--graph-canvas-bg);
}

.algos__canvas--editing {
  height: clamp(34rem, calc(100vh - 20rem), 40rem);
}

.algos__editor {
  height: 100%;
}

.algos__error {
  position: absolute;
  inset: auto var(--space-3) var(--space-3);
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--graph-red-stroke);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
}

.algos__error p {
  margin: 0;
}

.algos__error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.algos__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  -webkit-user-select: none;
  user-select: none;
}

.algos__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.algos__swatch {
  flex: none;
  width: 14px;
  height: 14px;
  border-radius: 999px;
}

.algos__swatch--current {
  background: var(--graph-active);
}

.algos__swatch--frontier {
  border: 2px dashed var(--graph-active);
}

.algos__swatch--visited {
  border: 2px solid var(--color-accent);
  background: var(--color-accent-muted);
}

.algos__swatch--tree {
  height: 4px;
  border-radius: 2px;
  background: var(--color-accent);
}

.algos__swatch--labels {
  width: auto;
  height: auto;
  padding: 0 4px;
  border-radius: 4px;
  background: var(--color-surface-muted);
}

.algos__swatch--labels::after {
  content: "3";
  color: var(--color-text);
  font-size: 11px;
  font-weight: 700;
}

.algos__edit-hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.algos__side {
  gap: var(--space-4);
}

.algos-swap-enter-active,
.algos-swap-leave-active,
.algos-fade-enter-active,
.algos-fade-leave-active {
  transition:
    opacity 220ms var(--ease-out),
    transform 220ms var(--ease-out);
}

.algos-swap-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.algos-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.algos-fade-enter-from,
.algos-fade-leave-to {
  opacity: 0;
}

@media (max-width: 80rem) {
  .algos__layout {
    grid-template-columns: 13rem minmax(0, 1fr);
  }

  .algos__side {
    grid-column: 1 / -1;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
  }
}

@media (max-width: 56rem) {
  .algos__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .algos__list {
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  }

  .algos__canvas {
    height: 20rem;
  }

  .algos__graph-actions {
    margin-left: 0;
  }
}
</style>
