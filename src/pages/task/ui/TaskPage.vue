<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { createEmptyGraph, setDirected, type Graph } from "@/entities/graph";
import { canChangeTask, useUserStore } from "@/entities/user";
import { GuidedTour, TASK_TOUR } from "@/features/guided-tour";
import { setPageTitle } from "@/shared/lib/pageMeta";
import { rememberRecentTask } from "@/shared/lib/recentTasks";
import { useElementSize } from "@/shared/lib/useElementSize";
import { UiButton, UiCheckbox, UiSegmented } from "@/shared/ui";
import { GraphEditor } from "@/widgets/graph-editor";
import {
  canPickDirection,
  checkMarks,
  CheckResultNotice,
  startAnswer,
  takeHandedAnswer,
  TaskCondition,
  taskHints,
} from "@/widgets/task-view";
import { burstSparks, emptyGraphNote, repeatJoke, successTitle } from "../model/checkMotion";
import { isTaskMissing, loadTaskErrorText, solveErrorText } from "../model/errors";
import { useSolve } from "../model/useSolve";
import { useTask } from "../model/useTask";
import { needsTabs, TASK_TABS } from "../model/taskTab";
import { useNextTask } from "../model/useTaskExtras";
import TaskDeleteButton from "./TaskDeleteButton.vue";
import TaskEditLink from "./TaskEditLink.vue";

const SPARKS = burstSparks(18);
const FLASH_TIME = 1400;
const SPIN_TIME = 600;

const route = useRoute();
const router = useRouter();
const { view, authorId, isUnsupported, loading, error, load } = useTask();
const { checking, result, error: checkError, check, clear } = useSolve();
const userStore = useUserStore();
const { next: nextTask, load: loadNextTask } = useNextTask();

const canChange = computed(() => canChangeTask(userStore.user, authorId.value));

function onDeleted() {
  router.push({ name: "tasks" });
}

const answer = ref<Graph>(createEmptyGraph(false));
const answerKey = ref(0);
const repeats = ref(0);
const successes = ref(0);
const resultKey = ref(0);
const flash = ref("");
const flashKey = ref(0);
const spinning = ref(false);
const editor = ref<InstanceType<typeof GraphEditor> | null>(null);
let flashTimer = 0;
let spinTimer = 0;

const root = ref<HTMLElement | null>(null);
const { width } = useElementSize(root);
const hasTabs = computed(() => needsTabs(width.value));
const tab = ref("condition");

const taskId = computed(() => String(route.params.id));
const hints = computed(() => (view.value === null ? [] : taskHints(view.value)));
const canPick = computed(() => view.value !== null && canPickDirection(view.value));
const checkErrorText = computed(() => {
  if (checkError.value === null) {
    return "";
  }
  return solveErrorText(checkError.value);
});

const marks = computed(() => (view.value === null ? {} : checkMarks(view.value, result.value)));
const solved = computed(() => result.value !== null && result.value.isCorrect);
const successText = computed(() => successTitle(Math.max(successes.value - 1, 0)));

const note = computed(() => {
  if (result.value === null || result.value.isCorrect) {
    return "";
  }
  const joke = repeatJoke(repeats.value);
  if (joke !== "") {
    return joke;
  }
  return emptyGraphNote(answer.value.vertices.length);
});

const checkLabel = computed(() => {
  if (checking.value) {
    return "Проверяю";
  }
  if (solved.value) {
    return "Решено верно";
  }
  return hasTabs.value ? "Проверить" : "Проверить решение";
});

watch(
  taskId,
  (id) => {
    tab.value = "condition";
    load(id);
  },
  { immediate: true },
);

watch(view, (value) => {
  restartAnswer();
  if (value !== null) {
    setPageTitle(value.name);
    rememberRecentTask({ id: value.id, name: value.name });
    const handed = takeHandedAnswer(value.id);
    if (handed !== null) {
      answer.value = handed;
      answerKey.value = answerKey.value + 1;
    }
  }
});

watch(answer, () => {
  clear();
  repeats.value = 0;
});

watch(result, (value) => {
  if (value === null) {
    return;
  }
  resultKey.value = resultKey.value + 1;
  if (value.isCorrect) {
    if (view.value !== null) {
      loadNextTask(view.value.id, view.value.category);
    }
    successes.value = successes.value + 1;
    showFlash("success");
    if (editor.value !== null) {
      editor.value.playWave();
    }
  } else {
    showFlash("error");
  }
});

function showFlash(kind: string) {
  window.clearTimeout(flashTimer);
  flash.value = kind;
  flashKey.value = flashKey.value + 1;
  flashTimer = window.setTimeout(() => {
    flash.value = "";
  }, FLASH_TIME);
}

function restartAnswer() {
  if (view.value === null) {
    return;
  }
  answer.value = startAnswer(view.value);
  answerKey.value = answerKey.value + 1;
}

function onRestart() {
  restartAnswer();
  window.clearTimeout(spinTimer);
  spinning.value = true;
  spinTimer = window.setTimeout(() => {
    spinning.value = false;
  }, SPIN_TIME);
}

function onDirectedChange(isDirected: boolean) {
  answer.value = setDirected(answer.value, isDirected);
}

function onCheck() {
  if (view.value === null || checking.value) {
    return;
  }
  tab.value = "answer";
  if (result.value !== null && !result.value.isCorrect) {
    repeats.value = repeats.value + 1;
    showFlash("error");
    return;
  }
  check(view.value, answer.value);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    onCheck();
  }
}

function sparkStyle(index: number): Record<string, string> {
  const spark = SPARKS[index];
  return {
    "--dx": spark.dx + "px",
    "--dy": spark.dy + "px",
    width: spark.size + "px",
    height: spark.size + "px",
    animationDelay: spark.delay + "ms",
  };
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  window.clearTimeout(flashTimer);
  window.clearTimeout(spinTimer);
});
</script>

<template>
  <main ref="root" class="task-page">
    <p v-if="loading" class="task-page__message">
      <span class="task-page__loader" aria-hidden="true"> <span /><span /><span /> </span>
      Загружаю задачу…
    </p>
    <div
      v-else-if="error !== null"
      class="task-page__message task-page__message--error"
      role="alert"
    >
      <span>{{ loadTaskErrorText(error) }}</span>
      <RouterLink v-if="isTaskMissing(error)" :to="{ name: 'tasks' }">К списку задач</RouterLink>
      <UiButton v-else size="sm" @click="load(taskId)">Повторить</UiButton>
    </div>
    <p v-else-if="isUnsupported" class="task-page__message">
      Это задача на написание кода. Такие задачи новый сайт пока не открывает.
    </p>

    <div
      v-else-if="view !== null"
      class="task-page__body"
      :class="{ 'task-page__body--tabs': hasTabs }"
    >
      <UiSegmented
        v-if="hasTabs"
        v-model="tab"
        class="task-page__tabs"
        :options="TASK_TABS"
        label="Часть задачи"
      />
      <TaskCondition
        v-show="!hasTabs || tab === 'condition'"
        id="task-panel-condition"
        :view="view"
        :hints="hints"
        :marks="marks"
        :checking="checking"
        :pinned="hasTabs"
      >
        <template #top>
          <RouterLink class="task-page__back" :to="{ name: 'tasks' }">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 6 L9 12 L15 18" />
            </svg>
            Все задачи
          </RouterLink>
        </template>
        <template #bottom>
          <button
            type="button"
            class="task-page__side-check"
            :class="{ 'task-page__side-check--solved': solved && !checking }"
            :disabled="checking"
            :aria-busy="checking"
            title="Проверить решение (Ctrl+Enter)"
            @click="onCheck"
          >
            <svg v-if="solved && !checking" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12.5 L10 17.5 L19 7" />
            </svg>
            <svg v-else viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="6" cy="17" r="2.5" />
              <circle cx="12" cy="7" r="2.5" />
              <circle cx="18" cy="17" r="2.5" />
              <path d="M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5" />
            </svg>
            {{ checkLabel }}
          </button>
          <TaskEditLink v-if="canChange" :task-id="view.id" />
          <TaskDeleteButton
            v-if="canChange"
            :task-id="view.id"
            :task-name="view.name"
            @deleted="onDeleted"
          />
        </template>
      </TaskCondition>

      <section
        v-show="!hasTabs || tab === 'answer'"
        id="task-panel-answer"
        class="task-page__answer"
        aria-labelledby="task-page-answer-title"
      >
        <h2 id="task-page-answer-title" class="task-page__hidden-title">Ваше решение</h2>
        <GraphEditor
          ref="editor"
          :key="answerKey"
          v-model:graph="answer"
          :rules="view.rules"
          :hints="false"
          class="task-page__editor"
        >
          <template #tools>
            <div class="task-page__tools">
              <UiCheckbox
                v-if="canPick"
                :model-value="answer.isDirected"
                label="Ориентированный"
                @update:model-value="onDirectedChange"
              />
              <span v-if="canPick" class="task-page__divider" aria-hidden="true" />
              <button
                type="button"
                class="task-page__tool"
                :class="{ 'task-page__tool--spin': spinning }"
                title="Вернуть решение к началу"
                @click="onRestart"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 12 A8 8 0 1 0 6.5 6.2" />
                  <path d="M4 4 V9 H9" />
                </svg>
                Заново
              </button>
            </div>
          </template>

          <template #actions>
            <div class="task-page__check">
              <Transition name="task-page-card" mode="out-in">
                <CheckResultNotice
                  v-if="result !== null"
                  :key="resultKey"
                  class="task-page__result"
                  :result="result"
                  :success-title="successText"
                  :note="note"
                  closable
                  @close="clear"
                >
                  <template v-if="result.isCorrect" #actions>
                    <RouterLink
                      v-if="nextTask !== null"
                      class="task-page__next"
                      :to="{ name: 'task', params: { id: nextTask.id } }"
                      :title="nextTask.name"
                    >
                      <span class="task-page__next-words">
                        <span class="task-page__next-label">Следующая задача</span>
                        <span class="task-page__next-name">{{ nextTask.name }}</span>
                      </span>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M5 12 H19 M13 6 L19 12 L13 18" />
                      </svg>
                    </RouterLink>
                    <RouterLink class="task-page__to-list" :to="{ name: 'tasks' }">
                      К списку задач
                    </RouterLink>
                  </template>
                </CheckResultNotice>
                <div
                  v-else-if="checkErrorText !== ''"
                  key="error"
                  class="task-page__check-error"
                  role="alert"
                >
                  {{ checkErrorText }}
                </div>
              </Transition>

              <div class="task-page__check-row">
                <span
                  v-if="flash === 'success'"
                  :key="flashKey"
                  class="task-page__sparks"
                  aria-hidden="true"
                >
                  <span
                    v-for="(spark, index) in SPARKS"
                    :key="index"
                    class="task-page__spark"
                    :class="'task-page__spark--' + spark.color"
                    :style="sparkStyle(index)"
                  />
                </span>
                <button
                  type="button"
                  class="task-page__check-button"
                  :class="{
                    'task-page__check-button--busy': checking,
                    'task-page__check-button--solved': solved && !checking,
                    'task-page__check-button--shake-a': flash === 'error' && flashKey % 2 === 0,
                    'task-page__check-button--shake-b': flash === 'error' && flashKey % 2 === 1,
                  }"
                  :aria-busy="checking"
                  title="Проверить решение (Ctrl+Enter)"
                  @click="onCheck"
                >
                  <span class="task-page__check-icon" aria-hidden="true">
                    <span v-if="checking" class="task-page__check-dots">
                      <span /><span /><span />
                    </span>
                    <svg v-else-if="solved" viewBox="0 0 24 24">
                      <path d="M5 12.5 L10 17.5 L19 7" />
                    </svg>
                    <svg v-else viewBox="0 0 24 24">
                      <circle cx="6" cy="17" r="2.5" />
                      <circle cx="12" cy="7" r="2.5" />
                      <circle cx="18" cy="17" r="2.5" />
                      <path d="M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5" />
                    </svg>
                  </span>
                  {{ checkLabel }}
                </button>
              </div>
            </div>
          </template>
        </GraphEditor>

        <div
          v-if="flash !== ''"
          :key="'flash-' + flashKey"
          class="task-page__flash"
          :class="'task-page__flash--' + flash"
          aria-hidden="true"
        />
        <div v-if="checking" class="task-page__scan" aria-hidden="true" />
      </section>
    </div>
    <GuidedTour v-if="view !== null" id="task" :steps="TASK_TOUR" :delay="1200" />
  </main>
</template>

<style scoped src="./TaskPage.css"></style>
