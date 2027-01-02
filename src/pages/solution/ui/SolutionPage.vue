<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useUserStore } from "@/entities/user";
import { useElementSize } from "@/shared/lib/useElementSize";
import { UiBackLink, UiButton, UiSegmented } from "@/shared/ui";
import { GraphCanvas } from "@/widgets/graph-editor";
import {
  checkMarks,
  CheckResultNotice,
  handOffAnswer,
  loadTaskAttempts,
  needsTabs,
  TASK_TABS,
  TaskCondition,
} from "@/widgets/task-view";
import { isSolutionMissing, loadSolutionErrorText } from "../model/errors";
import { attemptPlace, diffSummary, graphDiff } from "../model/graphDiff";
import { useSolution } from "../model/useSolution";
import GraphDiffView from "./GraphDiffView.vue";
import SolutionNav from "./SolutionNav/SolutionNav.vue";
import SolutionTools from "./SolutionTools/SolutionTools.vue";

const FLASH_TIME = 1300;
const FLOATING_PANELS_FROM = 1100;

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { view, answer, result, isUnsupported, loading, error, load } = useSolution();

const canvas = ref<InstanceType<typeof GraphCanvas> | null>(null);
const showDiff = ref(false);
const attemptIds = ref<string[]>([]);
const attemptOk = ref<Record<string, boolean>>({});
const resultKey = ref(0);
const flash = ref("");
let attemptsTask = "";
let flashTimer = 0;

const root = ref<HTMLElement | null>(null);
const { width } = useElementSize(root);
const hasTabs = computed(() => needsTabs(width.value));
const isCompact = computed(() => width.value > 0 && width.value < FLOATING_PANELS_FROM);
const tab = ref("answer");

const solutionId = computed(() => String(route.params.id));
const userId = computed(() => (userStore.user === null ? "" : userStore.user.id));
const place = computed(() => attemptPlace(attemptIds.value, solutionId.value));
const marks = computed(() => (view.value === null ? {} : checkMarks(view.value, result.value)));

const diff = computed(() => {
  if (view.value === null || view.value.graph === null || answer.value === null) {
    return null;
  }
  return graphDiff(view.value.graph, answer.value);
});

const diffLines = computed(() => (diff.value === null ? [] : diffSummary(diff.value.counts)));

watch(solutionId, (id) => load(id), { immediate: true });

watch(
  answer,
  (now, before) => {
    if (before !== null && now !== null && canvas.value !== null) {
      canvas.value.expectJump(before);
    }
  },
  { flush: "pre" },
);

watch(answer, (now, before) => {
  if (before !== null && now !== null) {
    nextTick(() => {
      if (canvas.value !== null) {
        canvas.value.fitView();
      }
    });
  }
});

watch(result, (value) => {
  if (value === null) {
    return;
  }
  resultKey.value = resultKey.value + 1;
  window.clearTimeout(flashTimer);
  flash.value = value.isCorrect ? "ok" : "fail";
  flashTimer = window.setTimeout(() => {
    flash.value = "";
  }, FLASH_TIME);
});

watch(view, refreshAttempts);
watch(userId, refreshAttempts);

async function refreshAttempts() {
  if (view.value === null || userId.value === "") {
    return;
  }
  if (view.value.id === attemptsTask && attemptIds.value.includes(solutionId.value)) {
    return;
  }
  attemptsTask = view.value.id;
  const items = await loadTaskAttempts(view.value.id, userId.value);
  if (items === null) {
    return;
  }
  const ids: string[] = [];
  const ok: Record<string, boolean> = {};
  for (const item of items) {
    ids.push(item.id);
    ok[item.id] = item.isCorrect;
  }
  attemptIds.value = ids;
  attemptOk.value = ok;
}

function goTo(id: string | null) {
  if (id !== null) {
    router.push({ name: "solution", params: { id: id } });
  }
}

function continueFromHere() {
  if (view.value === null || answer.value === null) {
    return;
  }
  handOffAnswer(view.value.id, answer.value);
  router.push({ name: "task", params: { id: view.value.id } });
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

function onKeydown(event: KeyboardEvent) {
  if (place.value === null || isTyping(event.target) || event.ctrlKey || event.metaKey) {
    return;
  }
  if (event.key === "ArrowLeft") {
    goTo(place.value.previous);
  } else if (event.key === "ArrowRight") {
    goTo(place.value.next);
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  window.clearTimeout(flashTimer);
});
</script>

<template>
  <main ref="root" class="solution-page">
    <p v-if="view === null && loading" class="solution-page__message">
      <span class="solution-page__loader" aria-hidden="true"><span /><span /><span /></span>
      Загружаю решение…
    </p>
    <div
      v-else-if="error !== null"
      class="solution-page__message solution-page__message--error"
      role="alert"
    >
      <span>{{ loadSolutionErrorText(error) }}</span>
      <UiButton v-if="isSolutionMissing(error)" size="sm" :to="{ name: 'solutions' }">
        К моим решениям
      </UiButton>
      <UiButton v-else size="sm" @click="load(solutionId)">Повторить</UiButton>
    </div>
    <p v-else-if="isUnsupported" class="solution-page__message">
      Это решение задачи на написание кода или задачи, которой больше нет. Такие решения новый сайт
      пока не открывает.
    </p>

    <div
      v-else-if="view !== null"
      class="solution-page__body"
      :class="{ 'solution-page__body--tabs': hasTabs }"
    >
      <UiSegmented
        v-if="hasTabs"
        v-model="tab"
        class="solution-page__tabs"
        :options="TASK_TABS"
        label="Часть страницы"
      />
      <TaskCondition
        v-show="!hasTabs || tab === 'condition'"
        :view="view"
        :hints="[]"
        :marks="marks"
        :pinned="hasTabs"
      >
        <template #top>
          <UiBackLink :to="{ name: 'solutions' }">Мои решения</UiBackLink>
        </template>
      </TaskCondition>

      <section
        v-show="!hasTabs || tab === 'answer'"
        class="solution-page__answer"
        aria-labelledby="solution-page-answer-title"
      >
        <h2 id="solution-page-answer-title" class="solution-page__hidden-title">Ваше решение</h2>
        <div
          class="solution-page__stage"
          :class="{
            'solution-page__stage--busy': loading,
            'solution-page__stage--compact': isCompact,
          }"
        >
          <Transition name="solution-swap" mode="out-in">
            <GraphDiffView
              v-if="showDiff && diff !== null"
              key="diff"
              class="solution-page__view"
              :diff="diff"
            />
            <div
              v-else-if="answer !== null"
              key="canvas"
              class="solution-page__view solution-page__canvas"
            >
              <GraphCanvas ref="canvas" :graph="answer" readonly />
            </div>
            <p v-else key="none" class="solution-page__view solution-page__none">
              Решение не нашлось на сервере.
            </p>
          </Transition>

          <SolutionNav
            v-if="place !== null"
            :ids="attemptIds"
            :solved="attemptOk"
            :current-id="solutionId"
            :place="place"
            :compact="isCompact"
            @go="goTo"
          />
          <SolutionTools
            v-model:comparing="showDiff"
            :task-id="view.id"
            :can-compare="diff !== null"
            :can-continue="answer !== null"
            :compact="isCompact"
            @continue="continueFromHere"
          />

          <Transition name="solution-card">
            <ul v-if="showDiff && diff !== null" class="solution-page__diff-text">
              <li v-for="line in diffLines" :key="line">{{ line }}</li>
            </ul>
          </Transition>

          <Transition name="solution-card" mode="out-in">
            <CheckResultNotice
              v-if="result !== null"
              :key="resultKey"
              class="solution-page__result"
              :result="result"
              success-title="Решение верное"
              failure-title="Решение неверное"
            />
          </Transition>

          <div
            v-if="flash !== ''"
            :key="'flash-' + resultKey"
            class="solution-page__flash"
            :class="'solution-page__flash--' + flash"
            aria-hidden="true"
          />
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped src="./SolutionPage.css"></style>
