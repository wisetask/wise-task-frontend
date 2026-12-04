<script setup lang="ts">
import { ref } from "vue";
import type { LibraryGraph } from "../api/graphs";
import { emptyLibraryFilters } from "../model/filters";
import GraphLibraryCatalog from "./GraphLibraryCatalog.vue";

const emit = defineEmits<{ select: [item: LibraryGraph] }>();
const filters = ref(emptyLibraryFilters());
</script>

<template>
  <GraphLibraryCatalog v-model="filters" picker @select="emit('select', $event)" />
</template>
