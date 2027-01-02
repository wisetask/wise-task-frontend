<script setup lang="ts">
import { computed } from "vue";
import { categoryColor } from "@/shared/lib/categoryColor";
import { GraphMiniature } from "@/widgets/task-view";
import { taskGraph, type TaskDraft } from "../../model/taskDraft";

const TEXT_LIMIT = 140;

const props = defineProps<{ draft: TaskDraft; title: string }>();

const cardClass = computed(() => "constructor-cat-" + categoryColor(props.draft.category));
const text = computed(() => {
  const description = props.draft.description.trim();
  if (description === "") {
    return "Здесь появится начало описания.";
  }
  return description.length > TEXT_LIMIT
    ? description.slice(0, TEXT_LIMIT).trimEnd() + "…"
    : description;
});
const graph = computed(() => {
  const picture = taskGraph(props.draft);
  return picture === null || picture.vertices.length === 0 ? null : picture;
});
</script>

<template>
  <section class="constructor__card-preview" aria-labelledby="constructor-card-title">
    <h2 id="constructor-card-title" class="constructor__side-title">Карточка в каталоге</h2>
    <article class="constructor__card" :class="cardClass">
      <span class="constructor__card-chip">
        {{ draft.category.trim() === "" ? "Без категории" : draft.category }}
      </span>
      <h3 class="constructor__card-name">{{ title }}</h3>
      <p class="constructor__card-text">{{ text }}</p>
      <GraphMiniature v-if="graph !== null" class="constructor__card-graph" :graph="graph" />
    </article>
  </section>
</template>

<style scoped src="./CardPreview.css"></style>
