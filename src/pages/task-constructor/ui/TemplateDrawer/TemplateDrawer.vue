<script setup lang="ts">
import type { Graph } from "@/entities/graph";
import { GraphMiniature } from "@/widgets/task-view";
import { buildTemplate, GRAPH_TEMPLATES, type TemplateId } from "../../model/graphTemplates";

const emit = defineEmits<{ pick: [id: TemplateId] }>();

const templateGraphs = new Map<TemplateId, Graph>();
for (const template of GRAPH_TEMPLATES) {
  templateGraphs.set(template.id, buildTemplate(template.id, false));
}
</script>

<template>
  <div class="constructor__templates" role="group" aria-label="Шаблоны графов">
    <button
      v-for="(template, index) in GRAPH_TEMPLATES"
      :key="template.id"
      type="button"
      class="constructor__template"
      :style="{ '--index': String(index) }"
      :title="'Вставить: ' + template.title"
      @click="emit('pick', template.id)"
    >
      <GraphMiniature
        class="constructor__template-picture"
        :graph="templateGraphs.get(template.id) ?? null"
      />
      <span class="constructor__template-title">{{ template.title }}</span>
      <span class="constructor__template-note">{{ template.note }}</span>
    </button>
  </div>
</template>

<style scoped src="./TemplateDrawer.css"></style>
