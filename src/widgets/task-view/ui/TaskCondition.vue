<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { readConditionOpen, storeConditionOpen } from "../lib/conditionPanel";
import { descriptionParts } from "../lib/description";
import type { CheckMark } from "../lib/checkResult";
import type { TaskCheck, TaskView } from "../lib/taskView";
import TaskGraphPreview from "./TaskGraphPreview.vue";

const props = withDefaults(
  defineProps<{
    view: TaskView;
    hints: string[];
    marks?: Record<string, CheckMark>;
    checking?: boolean;
    pinned?: boolean;
  }>(),
  {
    marks: () => ({}),
    checking: false,
    pinned: false,
  },
);

const graphTitleId = useId();
const checksTitleId = useId();
const wantsOpen = ref(readConditionOpen());
const open = computed(() => props.pinned || wantsOpen.value);

const parts = computed(() => descriptionParts(props.view.description));

const toggleTitle = computed(() => (open.value ? "Свернуть условие" : "Показать условие"));

function checkStyle(index: number): Record<string, string> {
  return {
    "--pop-delay": 380 + index * 90 + "ms",
    "--wait-delay": index * 160 + "ms",
  };
}

function markOf(check: TaskCheck): string {
  const mark = props.marks[check.pluginId];
  if (mark === undefined) {
    return "";
  }
  return mark;
}

function checkClass(check: TaskCheck): Record<string, boolean> {
  const mark = markOf(check);
  return {
    "task-condition__check--ok": mark === "ok" && !props.checking,
    "task-condition__check--fail": mark === "fail" && !props.checking,
    "task-condition__check--busy": props.checking,
  };
}

function toggle() {
  wantsOpen.value = !wantsOpen.value;
  storeConditionOpen(wantsOpen.value);
}
</script>

<template>
  <aside
    class="task-condition"
    :class="{ 'task-condition--closed': !open, 'task-condition--pinned': pinned }"
  >
    <button
      v-if="!pinned"
      type="button"
      class="task-condition__toggle"
      :title="toggleTitle"
      :aria-label="toggleTitle"
      :aria-expanded="open"
      @click="toggle"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 6 L9 12 L15 18" />
      </svg>
    </button>

    <button v-if="!open" type="button" class="task-condition__rail" @click="toggle">
      <span class="task-condition__rail-text">Условие · {{ view.name }}</span>
    </button>

    <div v-else class="task-condition__body">
      <div v-if="$slots.top" class="task-condition__top">
        <slot name="top" />
      </div>
      <div class="task-condition__meta">
        <span v-if="view.category !== ''" class="task-condition__category">
          {{ view.category }}
        </span>
        <span v-if="view.author !== ''" class="task-condition__author">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20 C5 15, 19 15, 20 20" />
          </svg>
          {{ view.author }}
        </span>
      </div>
      <h1 class="task-condition__name">{{ view.name }}</h1>
      <p class="task-condition__description">
        <template v-for="(part, index) in parts" :key="index">
          <a
            v-if="part.href !== ''"
            class="task-condition__link"
            :href="part.href"
            :title="part.href"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ part.text }}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M6 3 H3 V13 H13 V10 M9 3 H13 V7 M13 3 L7 9" />
            </svg>
          </a>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>
      <ul v-if="hints.length > 0" class="task-condition__hints">
        <li v-for="hint in hints" :key="hint">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11 V16 M12 8 V8.5" />
          </svg>
          {{ hint }}
        </li>
      </ul>
      <section
        v-if="view.graph !== null"
        class="task-condition__section"
        :aria-labelledby="graphTitleId"
      >
        <h2 :id="graphTitleId" class="task-condition__title">Граф задачи</h2>
        <p v-if="view.skippedEdges > 0" class="task-condition__note">
          Часть рёбер не показана: редактор пока не умеет кратные рёбра.
        </p>
        <TaskGraphPreview :graph="view.graph" />
      </section>
      <section
        v-if="view.checks.length > 0"
        class="task-condition__section"
        :aria-labelledby="checksTitleId"
      >
        <h2 :id="checksTitleId" class="task-condition__title">Что проверяется</h2>
        <ol class="task-condition__checks">
          <li
            v-for="(item, index) in view.checks"
            :key="item.pluginId + item.text"
            class="task-condition__check"
            :class="checkClass(item)"
          >
            <span class="task-condition__check-number" :style="checkStyle(index)">
              <svg
                v-if="markOf(item) === 'ok' && !checking"
                key="ok"
                class="task-condition__check-icon"
                viewBox="0 0 16 16"
                aria-label="пройдена"
              >
                <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
              </svg>
              <svg
                v-else-if="markOf(item) === 'fail' && !checking"
                key="fail"
                class="task-condition__check-icon"
                viewBox="0 0 16 16"
                aria-label="не пройдена"
              >
                <path d="M4.5 4.5 L11.5 11.5 M11.5 4.5 L4.5 11.5" />
              </svg>
              <template v-else>{{ index + 1 }}</template>
            </span>
            {{ item.text }}
          </li>
        </ol>
      </section>
      <div v-if="$slots.bottom" class="task-condition__bottom">
        <slot name="bottom" />
      </div>
    </div>
  </aside>
</template>

<style scoped src="./TaskCondition.css"></style>
