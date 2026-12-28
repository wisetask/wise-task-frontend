<script setup lang="ts">
import { computed, ref } from "vue";
import type { Graph } from "@/entities/graph";
import { UiButton, UiCheckbox, UiSegmented } from "@/shared/ui";
import { GraphEditor } from "@/widgets/graph-editor";
import { TASK_TABS, TaskCondition } from "@/widgets/task-view";
import {
  canPickAnswerDirection,
  studentHints,
  studentRules,
  studentView,
  type TaskDraft,
} from "../../model/taskDraft";

const props = defineProps<{ draft: TaskDraft; graphKey: number; hasTabs: boolean }>();
const emit = defineEmits<{ restart: []; direct: [isDirected: boolean] }>();
const graph = defineModel<Graph>("graph", { required: true });

const tab = ref("condition");
const view = computed(() => studentView(props.draft));
const hints = computed(() => studentHints(props.draft));
const rules = computed(() => studentRules(props.draft));
const canPickDirection = computed(() => canPickAnswerDirection(props.draft));
</script>

<template>
  <section>
    <div class="constructor__trial-bar">
      <span class="constructor__trial-title">Так задачу увидит студент.</span>
      <span v-if="!hasTabs">
        Решайте как студент: правила работают по-настоящему, а черновик не меняется.
      </span>
      <UiButton size="sm" class="constructor__trial-restart" @click="emit('restart')">
        Начать заново
      </UiButton>
    </div>
    <UiSegmented
      v-if="hasTabs"
      v-model="tab"
      class="constructor__trial-tabs"
      :options="TASK_TABS"
      label="Часть задачи"
    />
    <div class="constructor__trial" :class="{ 'constructor__trial--tabs': hasTabs }">
      <TaskCondition
        v-show="!hasTabs || tab === 'condition'"
        class="constructor__task"
        :view="view"
        :hints="hints"
        :pinned="hasTabs"
      >
        <template #top>
          <span class="constructor__draft-badge">Черновик</span>
        </template>
        <template v-if="draft.hasGraph && draft.graph.vertices.length === 0" #bottom>
          <p class="constructor__hint">Граф пока пустой: нарисуйте его на вкладке «Граф».</p>
        </template>
      </TaskCondition>
      <section
        v-show="!hasTabs || tab === 'answer'"
        class="constructor__answer"
        aria-labelledby="constructor-answer-title"
      >
        <div class="constructor__answer-bar">
          <h2 id="constructor-answer-title" class="constructor__answer-title">Ваше решение</h2>
          <UiCheckbox
            v-if="canPickDirection"
            :model-value="graph.isDirected"
            label="Ориентированный граф"
            @update:model-value="emit('direct', $event)"
          />
          <UiButton
            variant="primary"
            size="sm"
            class="constructor__check"
            disabled
            title="Проверка появится вместе с сохранением задачи"
          >
            Проверить решение
          </UiButton>
        </div>
        <GraphEditor
          :key="graphKey"
          v-model:graph="graph"
          :rules="rules"
          class="constructor__editor"
        />
      </section>
    </div>
  </section>
</template>

<style scoped src="./StudentPanel.css"></style>
