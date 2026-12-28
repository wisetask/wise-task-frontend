<script setup lang="ts">
import type { ReadinessItem, ReadinessTarget, TaskDraft } from "../../model/taskDraft";
import CardPreview from "../CardPreview/CardPreview.vue";
import DraftForm from "../DraftForm/DraftForm.vue";
import ReadinessPanel from "../ReadinessPanel/ReadinessPanel.vue";

defineProps<{
  title: string;
  readiness: ReadinessItem[];
  summary: string;
  isReady: boolean;
  pinged: string;
}>();
const emit = defineEmits<{ open: [target: ReadinessTarget]; ping: [target: string] }>();
const draft = defineModel<TaskDraft>("draft", { required: true });
</script>

<template>
  <section>
    <div class="constructor__columns">
      <DraftForm v-model:draft="draft" :pinged="pinged" @ping="emit('ping', $event)" />
      <aside class="constructor__side">
        <ReadinessPanel
          :items="readiness"
          :summary="summary"
          :is-ready="isReady"
          :is-pinged="pinged === 'ring'"
          @open="emit('open', $event)"
        />
        <CardPreview :draft="draft" :title="title" />
      </aside>
    </div>
  </section>
</template>

<style scoped src="./MainPanel.css"></style>
