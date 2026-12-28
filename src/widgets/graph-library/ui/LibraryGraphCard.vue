<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { pluralize } from "@/widgets/graph-editor";
import { GraphMiniature } from "@/widgets/task-view";
import type { LibraryGraph } from "../api/graphs";

const props = defineProps<{ item: LibraryGraph; picker: boolean }>();
const emit = defineEmits<{ select: [item: LibraryGraph] }>();

const card = computed(() => {
  if (props.picker) {
    return { component: "button", attributes: { type: "button" } };
  }
  return {
    component: RouterLink,
    attributes: { to: { name: "graph", params: { id: props.item.id } } },
  };
});

function selectGraph() {
  if (props.picker) {
    emit("select", props.item);
  }
}
</script>

<template>
  <component
    :is="card.component"
    class="library-card"
    v-bind="card.attributes"
    @click="selectGraph"
  >
    <GraphMiniature class="library-card__picture" :graph="item.graph" />
    <strong class="library-card__title">{{ item.title }}</strong>
    <span>
      {{ item.vertexCount }} {{ pluralize(item.vertexCount, "вершина", "вершины", "вершин") }},
      {{ item.edgeCount }} {{ pluralize(item.edgeCount, "ребро", "ребра", "рёбер") }}
    </span>
    <span v-if="item.graph.isDirected">Ориентированный</span>
    <span v-else>Неориентированный</span>
    <span>{{ item.authorName }}</span>
  </component>
</template>

<style scoped src="./LibraryGraphCard.css"></style>
