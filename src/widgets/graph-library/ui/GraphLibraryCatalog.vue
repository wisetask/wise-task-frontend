<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from "vue";
import { RouterLink } from "vue-router";
import { UiButton, UiCheckbox, UiTextField } from "@/shared/ui";
import { GraphMiniature } from "@/widgets/task-view";
import type { LibraryGraph } from "../api/graphs";
import {
  emptyLibraryFilters,
  GRAPHQL_INT_MAX,
  hasLibraryFilters,
  parseCount,
  type LibraryFilters,
} from "../model/filters";
import { LIBRARY_PAGE_SIZE, useLibraryList } from "../model/useLibraryList";
import LibraryGraphCard from "./LibraryGraphCard.vue";

const props = defineProps<{ userId?: string; picker?: boolean; canCreate?: boolean }>();
const emit = defineEmits<{ select: [item: LibraryGraph] }>();
const filters = defineModel<LibraryFilters>({ required: true });

const list = useLibraryList();
const inputName = ref(filters.value.name);
const vertexId = useId();
const directionId = useId();
const filtered = computed(() => hasLibraryFilters(filters.value));
const filterKey = computed(() => {
  let authorId: string | undefined;
  if (filters.value.mine) {
    authorId = props.userId;
  }
  return JSON.stringify([
    filters.value.name,
    filters.value.mine,
    filters.value.direction,
    filters.value.vertices,
    authorId,
  ]);
});
const skeletonCount = computed(() => {
  if (!list.loading) {
    return 0;
  }
  if (props.picker || list.items.length > 0) {
    return 4;
  }
  return LIBRARY_PAGE_SIZE;
});
let searchTimer = 0;

watch(
  () => filters.value.name,
  (name) => {
    window.clearTimeout(searchTimer);
    inputName.value = name;
  },
);

watch(
  [filterKey, () => filters.value.pages],
  (current, previous) => {
    const reset = current[0] !== previous[0] || current[1] < (previous[1] ?? 1);
    void list.load(filters.value, props.userId, reset);
  },
  { immediate: true },
);

onBeforeUnmount(() => window.clearTimeout(searchTimer));

function updateFilter(changes: Partial<LibraryFilters>) {
  window.clearTimeout(searchTimer);
  filters.value = Object.assign(
    {},
    filters.value,
    { name: inputName.value.trim(), pages: 1 },
    changes,
  );
}

function search(name: string) {
  inputName.value = name;
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => updateFilter({}), 350);
}

function setDirection(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  if (value === "directed" || value === "undirected") {
    updateFilter({ direction: value });
  } else {
    updateFilter({ direction: "all" });
  }
}

function setVertices(event: Event) {
  const input = event.target as HTMLInputElement;
  const vertices = parseCount(input.value);
  if (input.value === "" || vertices !== null) {
    updateFilter({ vertices: vertices });
  } else {
    input.value = String(filters.value.vertices ?? "");
  }
}

function resetFilters() {
  inputName.value = "";
  updateFilter(emptyLibraryFilters());
}

function loadMore() {
  filters.value = Object.assign({}, filters.value, { pages: filters.value.pages + 1 });
}
</script>

<template>
  <section class="library-catalog" aria-label="Каталог графов">
    <div class="library-catalog__filters">
      <UiTextField
        label="Поиск по названию"
        :model-value="inputName"
        placeholder="Название графа"
        @update:model-value="search"
      />
      <label v-if="!picker" :for="directionId">
        Вид графа
        <select :id="directionId" :value="filters.direction" @change="setDirection">
          <option value="all">Все</option>
          <option value="directed">Ориентированные</option>
          <option value="undirected">Неориентированные</option>
        </select>
      </label>
      <label v-if="!picker" :for="vertexId">
        Число вершин
        <input
          :id="vertexId"
          type="number"
          min="0"
          :max="GRAPHQL_INT_MAX"
          step="1"
          :value="filters.vertices ?? ''"
          @change="setVertices"
        />
      </label>
      <UiCheckbox
        v-if="!picker && userId"
        label="Только мои"
        :model-value="filters.mine"
        @update:model-value="updateFilter({ mine: $event })"
      />
    </div>

    <div
      v-if="list.items.length || list.loading"
      class="library-catalog__grid"
      :aria-busy="list.loading"
    >
      <LibraryGraphCard
        v-for="item in list.items"
        :key="item.id"
        :item="item"
        :picker="picker === true"
        @select="emit('select', $event)"
      />
      <div
        v-for="index in skeletonCount"
        :key="'loading-' + index"
        class="library-catalog__skeleton"
      >
        <GraphMiniature :graph="null" loading />
      </div>
    </div>

    <div v-if="list.failed" class="library-catalog__status">
      <p role="alert">Не получилось загрузить графы.</p>
      <UiButton @click="list.load(filters, userId, false)">Повторить</UiButton>
    </div>
    <div
      v-else-if="!list.loading && list.items.length === 0"
      class="library-catalog__status"
      role="status"
    >
      <template v-if="filtered">
        <p>Ничего не нашлось</p>
        <UiButton @click="resetFilters">Сбросить фильтры</UiButton>
      </template>
      <template v-else>
        <p>В библиотеке пока нет графов.</p>
        <RouterLink v-if="canCreate && !picker" :to="{ name: 'graph-new' }"
          >Создать граф</RouterLink
        >
      </template>
    </div>
    <UiButton
      v-else-if="list.hasNext && !list.loading"
      class="library-catalog__more"
      @click="loadMore"
    >
      Показать ещё
    </UiButton>
  </section>
</template>

<style scoped>
.library-catalog {
  display: grid;
  gap: var(--space-5);
}

.library-catalog__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-4);
}

.library-catalog__filters label[for] {
  display: grid;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
}

.library-catalog__filters select,
.library-catalog__filters input[type="number"] {
  max-width: 100%;
  min-height: 2.5rem;
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.library-catalog__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
  gap: var(--space-4);
}

.library-catalog__skeleton {
  padding: var(--space-4);
  min-height: 13.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.library-catalog__skeleton :deep(.graph-mini) {
  width: 100%;
  height: 7rem;
}

.library-catalog__status,
.library-catalog__more {
  justify-self: center;
  text-align: center;
}
</style>
