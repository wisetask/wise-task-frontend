<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { CONSTRUCTOR_TOUR, GuidedTour } from "@/features/guided-tour";
import { backdropsAllowed } from "@/shared/lib/backdrops";
import { motionAllowed } from "@/shared/lib/motion";
import { usePageLayout } from "@/shared/lib/usePageLayout";
import type { LibraryGraph } from "@/widgets/graph-library";
import { vertexBurst } from "../lib/vertexBurst";
import type { EditableTask } from "../model/editDraft";
import { buildTemplate, findTemplate, type TemplateId } from "../model/graphTemplates";
import { readinessShare } from "../model/readinessRing";
import { submitTexts } from "../model/submitTexts";
import {
  draftReadiness,
  draftTitle,
  graphForRules,
  targetTab,
  type ConstructorTab,
  type ReadinessTarget,
  type TaskDraft,
} from "../model/taskDraft";
import { useConditionCatalog } from "../model/useConditionCatalog";
import { useDraft } from "../model/useDraft";
import { useDraftGraph } from "../model/useDraftGraph";
import { useEggs } from "../model/useEggs";
import { useLeaveGuard } from "../model/useLeaveGuard";
import { useLibraryImport } from "../model/useLibraryImport";
import { usePing } from "../model/usePing";
import { useSubmitTask } from "../model/useSubmitTask";
import { useToast } from "../model/useToast";
import { useTrial } from "../model/useTrial";
import ConditionsPanel from "./ConditionsPanel/ConditionsPanel.vue";
import ConstructorBackdrop from "./ConstructorBackdrop.vue";
import ConstructorHeader from "./ConstructorHeader/ConstructorHeader.vue";
import ConstructorToast from "./ConstructorToast/ConstructorToast.vue";
import CreatedNotice from "./CreatedNotice/CreatedNotice.vue";
import EditTaskBanner from "./EditTaskBanner.vue";
import GraphPanel from "./GraphPanel/GraphPanel.vue";
import LeaveDialog from "./LeaveDialog/LeaveDialog.vue";
import LibraryNotice from "./LibraryNotice/LibraryNotice.vue";
import MainPanel from "./MainPanel/MainPanel.vue";
import StudentPanel from "./StudentPanel/StudentPanel.vue";
import SubmitNotice from "./SubmitNotice/SubmitNotice.vue";

const props = withDefaults(defineProps<{ editTask?: EditableTask | null }>(), { editTask: null });

const router = useRouter();
const isEditing = props.editTask !== null;
const texts = submitTexts(isEditing);
const page = ref<HTMLElement | null>(null);
const { isNarrow } = usePageLayout(page);
const header = ref<InstanceType<typeof ConstructorHeader> | null>(null);
const graphPanel = ref<InstanceType<typeof GraphPanel> | null>(null);
const activeTab = ref<ConstructorTab>("main");
const isClearing = ref(false);
const libraryOpen = ref(false);

const { draft, isSaving, savePulse, reset } = useDraft(props.editTask);
const templatesOpen = ref(draft.value.graph.vertices.length === 0);
const { toast, show: showToast, hide: hideToast, runAction: runToastAction } = useToast();
const { pinged, ping } = usePing();
const { special, specialKey, skipEggOf } = useEggs(draft, showToast);
const { replaceGraph } = useDraftGraph(draft, graphPanel);
const { trialGraph, trialKey, restart, setTrialDirected } = useTrial(draft, activeTab);
const catalog = useConditionCatalog(draft, activeTab);
const library = useLibraryImport({
  hasGraph: () => draft.value.graph.vertices.length > 0,
  insert: insertLibraryGraph,
});
const { leaveTarget, markSaved, leave, stay } = useLeaveGuard(draft, props.editTask, hideToast);
const {
  problems,
  createdTask,
  shownProblems,
  needsSignIn,
  isSubmitting,
  errorMessage,
  hideNotices,
  submit,
} = useSubmitTask(draft, props.editTask, {
  onProblems: () => {
    activeTab.value = "main";
    ping("ring");
  },
  onCreated: () => {
    startOver();
    vertexBurst(header.value?.getSaveButton() ?? null);
  },
  onUpdated: (task, sentSnapshot) => {
    markSaved(sentSnapshot);
    router.push({ name: "task", params: { id: task.id } });
  },
});

const lively = computed(() => motionAllowed());
const backdrops = computed(() => backdropsAllowed());
const title = computed(() => draftTitle(draft.value));
const readiness = computed(() => draftReadiness(draft.value));
const isReady = computed(() => {
  const { done, total } = readinessShare(readiness.value);
  return total > 0 && done === total;
});
const summary = computed(() =>
  problems.value.length === 0
    ? texts.readyText
    : "Осталось заполнить: " + problems.value.length + ".",
);
const status = computed(() =>
  isEditing || isSaving.value ? texts.savedNote : "Браузер не даёт сохранить черновик",
);
const panel = computed(() => {
  const isForm = activeTab.value === "main" || activeTab.value === "conditions";
  return {
    id: "constructor-panel-" + activeTab.value,
    class: ["constructor__panel", "constructor__panel--" + (isForm ? "form" : activeTab.value)],
    role: "tabpanel",
    "aria-labelledby": "constructor-tab-" + activeTab.value,
  };
});

function insertLibraryGraph(item: LibraryGraph) {
  draft.value.hasGraph = true;
  activeTab.value = "graph";
  libraryOpen.value = false;
  templatesOpen.value = false;
  replaceGraph(graphForRules(item.graph, draft.value.rules));
}

function insertTemplate(id: TemplateId) {
  const graph = buildTemplate(id, draft.value.graph.isDirected);
  const hadGraph = draft.value.graph.vertices.length > 0;
  const name = "«" + findTemplate(id).title + "»";
  skipEggOf(graph);
  replaceGraph(graph);
  showToast(
    hadGraph
      ? name + " на месте прежнего графа. Ctrl+Z в редакторе вернёт как было."
      : name + " готов: вершины можно двигать, рёбра менять.",
  );
}

async function openTarget(target: ReadinessTarget) {
  activeTab.value = targetTab(target);
  await nextTick();
  ping(target);
  const field = page.value?.querySelector('[data-field="' + target + '"] :is(input, textarea)');
  if (field instanceof HTMLElement) {
    field.focus();
  }
}

function startOver() {
  reset();
  restart();
  activeTab.value = "main";
  isClearing.value = false;
  hideNotices();
}

function clearWithUndo() {
  const old: TaskDraft = draft.value;
  startOver();
  showToast("Черновик очищен.", "Вернуть", () => {
    draft.value = old;
  });
}

function onKeyDown(event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey) {
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    submit();
  } else if (event.code === "KeyS") {
    event.preventDefault();
    showToast(texts.ctrlSNote);
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <main ref="page" class="constructor" :class="{ 'constructor--narrow': isNarrow }">
    <ConstructorBackdrop
      v-if="backdrops"
      :lively="lively"
      :title="title"
      :category="draft.category"
      :vertices="draft.hasGraph ? draft.graph.vertices.length : null"
      :checks="draft.conditions.length"
      :special="special"
      :special-key="specialKey"
    />

    <ConstructorHeader
      ref="header"
      v-model:tab="activeTab"
      v-model:clearing="isClearing"
      :draft="draft"
      :title="title"
      :status="status"
      :button-text="texts.button"
      :save-pulse="savePulse"
      :is-saving="isSaving"
      :is-ready="isReady"
      :is-submitting="isSubmitting"
      :can-clear="!isEditing"
      :compact="isNarrow"
      @clear="clearWithUndo"
      @submit="submit"
    />

    <EditTaskBanner v-if="editTask !== null" :task-id="editTask.id" :task-name="editTask.name" />

    <CreatedNotice v-if="createdTask !== null" :task="createdTask" @close="createdTask = null" />
    <SubmitNotice
      v-else
      :problems="shownProblems"
      :problems-title="texts.problemsTitle"
      :needs-sign-in="needsSignIn"
      :error-message="errorMessage"
    />
    <LibraryNotice
      :pending="library.pending.value"
      :error="library.error.value"
      @accept="library.accept"
      @dismiss="library.dismiss"
      @retry="library.retry"
    />

    <MainPanel
      v-if="activeTab === 'main'"
      v-bind="panel"
      v-model:draft="draft"
      :title="title"
      :readiness="readiness"
      :summary="summary"
      :is-ready="isReady"
      :pinged="pinged"
      @open="openTarget"
      @ping="ping"
    />
    <GraphPanel
      v-else-if="activeTab === 'graph'"
      ref="graphPanel"
      v-bind="panel"
      v-model:draft="draft"
      v-model:templates-open="templatesOpen"
      v-model:library-open="libraryOpen"
      :can-use-library="library.canUseLibrary.value"
      :compact="isNarrow"
      @template="insertTemplate"
      @library="insertLibraryGraph"
    />
    <StudentPanel
      v-else-if="activeTab === 'student'"
      v-bind="panel"
      v-model:graph="trialGraph"
      :draft="draft"
      :graph-key="trialKey"
      :has-tabs="isNarrow"
      @restart="restart"
      @direct="setTrialDirected"
    />
    <ConditionsPanel
      v-else
      v-bind="panel"
      v-model:conditions="draft.conditions"
      :plugins="catalog.plugins.value"
      :graph-type="catalog.graphType.value"
      :incompatible="catalog.incompatible.value"
      :is-loading="catalog.loading.value"
      :error-text="catalog.error.value?.message ?? ''"
      @retry="catalog.retry"
    />

    <Transition name="constructor-toast">
      <ConstructorToast
        v-if="toast !== null"
        :key="toast.key"
        :toast="toast"
        @action="runToastAction"
        @close="hideToast"
      />
    </Transition>
    <Transition name="constructor-toast">
      <LeaveDialog v-if="leaveTarget !== null" @leave="leave" @stay="stay" />
    </Transition>
    <GuidedTour id="constructor" :steps="CONSTRUCTOR_TOUR" @step="activeTab = 'main'" />
  </main>
</template>

<style scoped src="./TaskConstructorPage.css"></style>
