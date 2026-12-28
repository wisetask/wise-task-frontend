<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useUserStore } from "@/entities/user";
import { motionAllowed } from "@/shared/lib/motion";
import { usePageLayout } from "@/shared/lib/usePageLayout";
import { UiButton, UiSegmented, UiSelect, type UiSegmentedOption } from "@/shared/ui";
import { GraphCanvas, GraphEditor } from "@/widgets/graph-editor";
import { GraphLibraryPicker, type LibraryGraph } from "@/widgets/graph-library";
import { canvasAnswer } from "../lib/answerMarks";
import { useAlgorithm } from "../model/useAlgorithm";
import { useGraphUpload } from "../model/useGraphUpload";
import { usePlayer } from "../model/usePlayer";
import { useStepKeys } from "../model/useStepKeys";
import AlgorithmIntro from "./AlgorithmIntro/AlgorithmIntro.vue";
import AlgorithmPicker from "./AlgorithmPicker/AlgorithmPicker.vue";
import ChoicePrompt from "./ChoicePrompt/ChoicePrompt.vue";
import GraphActions from "./GraphActions/GraphActions.vue";
import PseudoCode from "./PseudoCode.vue";
import StepControls from "./StepControls.vue";
import StepLegend from "./StepLegend/StepLegend.vue";
import StepState from "./StepState.vue";

const MODE_OPTIONS: UiSegmentedOption[] = [
  { value: "watch", label: "Смотреть" },
  { value: "try", label: "Сделай сам" },
];

const userStore = useUserStore();
const root = ref<HTMLElement | null>(null);
const { hasSides, isNarrow } = usePageLayout(root);
const {
  info,
  graph,
  startId,
  finishId,
  editing,
  isOwnGraph,
  canvasKey,
  trace,
  vertexOptions,
  wantsDirected,
  choose,
  showExample,
  showOwn,
  toggleEditing,
  makeDirected,
} = useAlgorithm();
const upload = useGraphUpload(showOwn);
const editor = ref<InstanceType<typeof GraphEditor> | null>(null);
const libraryOpen = ref(false);
const isDropping = ref(false);

const steps = computed(() => trace.value.steps);
const player = usePlayer(steps);
const { step, index, playing, pending, answered, picked, direct, missed, continueIn, mode, speed } =
  player;

const answerOnGraph = computed(() =>
  canvasAnswer(pending.value, {
    picked: picked.value,
    answered: answered.value,
    missed: missed.value,
  }),
);

const promptProps = computed(() =>
  pending.value === null
    ? null
    : {
        graph: graph.value,
        choice: pending.value,
        picked: picked.value,
        answered: answered.value,
        direct: direct.value,
        missed: missed.value,
        continueIn: continueIn.value,
      },
);
const promptEvents = {
  pick: player.pick,
  submit: player.submit,
  hint: player.hint,
  reveal: player.reveal,
  next: player.continueNow,
};
const prompt = ref<InstanceType<typeof ChoicePrompt> | null>(null);

const sideStep = computed(() => (editing.value ? null : step.value));

const canvasView = computed(() => {
  if (hasSides.value) {
    return canvasKey.value + "-wide";
  }
  return canvasKey.value + (isNarrow.value ? "-narrow" : "-medium");
});

const shownGraph = computed(() => {
  const labels = step.value?.edgeLabels ?? {};
  if (Object.keys(labels).length === 0) {
    return graph.value;
  }
  const edges = graph.value.edges.map((edge) => ({
    ...edge,
    label: labels[edge.id] ?? "",
    weight: 0,
  }));
  return { ...graph.value, edges };
});

watch(editing, async () => {
  await nextTick();
  editor.value?.fitView();
});

watch(prompt, (shown) => {
  const element: unknown = shown?.$el;
  if (element instanceof HTMLElement) {
    element.scrollIntoView({ block: "nearest", behavior: motionAllowed() ? "smooth" : "auto" });
  }
});

useStepKeys({
  isActive: () => !editing.value && !libraryOpen.value,
  next: () => {
    player.stop();
    player.next();
  },
  back: player.back,
  toggle: player.toggle,
});

function onEdit() {
  player.stop();
  upload.hideMessage();
  toggleEditing();
}

function onExample() {
  upload.hideMessage();
  showExample();
}

function onLibraryGraph({ graph: chosen, title }: LibraryGraph) {
  libraryOpen.value = false;
  upload.fromLibrary(chosen, title);
}

function onDrop(event: DragEvent) {
  isDropping.value = false;
  const file = event.dataTransfer?.files[0];
  if (file !== undefined) {
    upload.fromFile(file);
  }
}
</script>

<template>
  <main
    ref="root"
    class="algos"
    :class="{
      'algos--wide': hasSides,
      'algos--narrow': isNarrow,
      'algos--editing': editing,
      'algos--no-side': sideStep === null,
    }"
  >
    <header class="algos__head">
      <h1 class="algos__title">Алгоритмы на графах</h1>
      <p class="algos__lead">
        Смотрите алгоритм по шагам или угадывайте его следующий ход. Граф можно загрузить свой.
      </p>
    </header>

    <div class="algos__layout">
      <AlgorithmPicker
        v-if="!editing"
        class="algos__picker"
        :active="info"
        :compact="!hasSides"
        @choose="choose"
      />

      <section class="algos__stage" aria-labelledby="algorithm-title">
        <AlgorithmIntro :key="info.id" :info="info" />

        <div class="algos__settings">
          <template v-if="!editing && vertexOptions.length > 0">
            <UiSelect
              v-if="info.needsStart"
              v-model="startId"
              class="algos__vertex"
              :label="info.needsFinish ? 'Исток' : 'Начать с'"
              :options="vertexOptions"
            />
            <UiSelect
              v-if="info.needsFinish"
              v-model="finishId"
              class="algos__vertex"
              label="Сток"
              :options="vertexOptions"
            />
          </template>
          <UiSegmented v-if="!editing" v-model="mode" :options="MODE_OPTIONS" label="Режим" />
          <GraphActions
            class="algos__actions"
            :editing="editing"
            :is-own-graph="isOwnGraph"
            :can-use-library="userStore.isLoggedIn"
            @file="upload.fromFile"
            @sandbox="upload.fromSandbox"
            @library="libraryOpen = true"
            @edit="onEdit"
            @example="onExample"
          />
        </div>

        <p
          v-if="upload.message.value !== ''"
          class="algos__message"
          :class="{ 'algos__message--error': upload.isError.value }"
          :role="upload.isError.value ? 'alert' : 'status'"
        >
          {{ upload.message.value }}
          <UiButton size="sm" variant="ghost" @click="upload.hideMessage">Понятно</UiButton>
        </p>

        <section v-if="libraryOpen" class="algos__library" aria-label="Библиотека графов">
          <header class="algos__library-head">
            <h3 class="algos__library-title">Выберите граф</h3>
            <UiButton size="sm" @click="libraryOpen = false">Закрыть</UiButton>
          </header>
          <GraphLibraryPicker @select="onLibraryGraph" />
        </section>

        <div
          v-show="!libraryOpen"
          class="algos__canvas"
          :class="{ 'algos__canvas--dropping': isDropping }"
          @dragover.prevent="isDropping = true"
          @dragleave="isDropping = false"
          @drop.prevent="onDrop"
        >
          <GraphEditor
            v-if="editing"
            ref="editor"
            v-model:graph="graph"
            class="algos__editor"
            analysis
          />
          <GraphCanvas
            v-else
            :key="canvasView"
            :graph="shownGraph"
            readonly
            :algorithm-step="step"
            :answer="answerOnGraph"
            @answer="player.pick"
          />
          <Transition name="algos-fade">
            <div v-if="!editing && trace.error !== ''" class="algos__error" role="alert">
              <p>{{ trace.error }}</p>
              <div class="algos__error-actions">
                <UiButton v-if="wantsDirected" size="sm" variant="primary" @click="makeDirected">
                  Сделать ориентированным
                </UiButton>
                <UiButton size="sm" @click="onExample">Взять пример</UiButton>
              </div>
            </div>
          </Transition>
        </div>

        <p v-if="editing" class="algos__hint">
          Нарисуйте граф: инструменты слева, веса рёбер — справа после клика по ребру. Потом нажмите
          «Готово — запустить».
        </p>
        <template v-else>
          <p v-if="isNarrow && step !== null" class="algos__note" aria-live="polite">
            {{ step.note }}
          </p>
          <Transition name="algos-fade" mode="out-in">
            <ChoicePrompt
              v-if="isNarrow && promptProps !== null"
              :key="index"
              ref="prompt"
              v-bind="promptProps"
              v-on="promptEvents"
            />
          </Transition>
          <StepControls
            v-if="steps.length > 0"
            v-model:speed="speed"
            :index="index"
            :count="steps.length"
            :playing="playing"
            :waiting="pending !== null && !answered"
            @back="player.back"
            @next="player.next"
            @toggle="player.toggle"
            @restart="player.restart"
            @jump="player.jump"
          />
          <StepLegend :info="info" />
        </template>
      </section>

      <aside v-if="sideStep !== null" class="algos__side">
        <Transition name="algos-fade" mode="out-in">
          <ChoicePrompt
            v-if="!isNarrow && promptProps !== null"
            :key="index"
            v-bind="promptProps"
            v-on="promptEvents"
          />
        </Transition>
        <StepState
          :step="sideStep"
          :index="index"
          :result-title="info.resultTitle"
          :with-note="!isNarrow"
        />
        <PseudoCode :lines="info.lines" :active="sideStep.line" />
      </aside>
    </div>
  </main>
</template>

<style scoped src="./AlgorithmsPage.css"></style>
