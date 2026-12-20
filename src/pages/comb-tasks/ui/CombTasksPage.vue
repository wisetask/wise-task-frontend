<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { UiButton, UiEmptyState, UiIcon } from "@/shared/ui";
import { foundTasksText, isCombFilterEmpty } from "../model/combTaskList";
import { useCombTaskCatalog } from "../model/useCombTaskCatalog";
import CombCatalogSidebarLeft from "./CombCatalogSidebarLeft.vue";
import CombCatalogSidebarRight from "./CombCatalogSidebarRight.vue";
import CombPaginationBar from "./CombPaginationBar.vue";
import CombTaskCard from "./CombTaskCard.vue";
import CombDominoBackdrop from "./CombDominoBackdrop.vue";
// import CombPermutationsBackdrop from "./CombPermutationsBackdrop.vue";
import { backdropsAllowed } from "@/shared/lib/backdrops.ts";

const backdrops = computed(() => backdropsAllowed());
const {
  isReady,
  filter,
  categories,
  visibleTasks,
  pagination,
  allMatchingCount,
  solvedIds,
  recentTasks,
  getTaskMark,
  setCategory,
  setStatus,
  resetAllFilters,
  goToPage,
  loadMoreAppend,
  pickRandomMatchingTask,
  clearRecentCombTasks,
} = useCombTaskCatalog(12);

const searchInput = ref<HTMLInputElement | null>(null);
const searchFocused = ref(false);
const showScrollTop = ref(false);

const countSummary = computed(() => foundTasksText(pagination.value.totalItems));

function isTypingTarget(target: EventTarget | null): boolean {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLElement && target.isContentEditable;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "/" && !isTypingTarget(event.target) && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    searchInput.value?.focus();
    return;
  }
  if (event.key === "Escape" && event.target === searchInput.value) {
    if (filter.value.query !== "") {
      filter.value.query = "";
    } else {
      searchInput.value?.blur();
    }
  }
}

function onWindowScroll() {
  showScrollTop.value = window.scrollY > 600;
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("scroll", onWindowScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  window.removeEventListener("scroll", onWindowScroll);
});
</script>

<template>
  <div class="comb-tasks-page">
    <CombDominoBackdrop v-if="backdrops" />
    <!-- <CombPermutationsBackdrop v-if="backdrops" /> -->
    <CombCatalogSidebarLeft
      class="comb-tasks-page__left"
      :categories="categories"
      :active-category="filter.category"
      :active-status="filter.status"
      @pick-category="setCategory"
      @pick-status="setStatus"
    />

    <main class="comb-tasks-main">
      <header class="comb-tasks-main__head">
        <div>
          <h1 class="comb-tasks-main__title">Задачи</h1>
          <p class="comb-tasks-main__subtitle">
            Комбинаторные задачи с автоматической проверкой аналитических формул
          </p>
        </div>

        <svg class="comb-tasks-main__art" viewBox="0 0 162 54" aria-hidden="true">
          <g transform="translate(36, 9)">
            <rect class="comb-art__tile" x="0" y="0" width="16" height="36" rx="4" />
            <rect class="comb-art__tile" x="20" y="0" width="16" height="36" rx="4" />
            <rect
              class="comb-art__tile comb-art__tile--on"
              x="40"
              y="0"
              width="36"
              height="16"
              rx="4"
            />
            <rect class="comb-art__tile" x="40" y="20" width="36" height="16" rx="4" />
            <rect
              class="comb-art__tile comb-art__tile--accent"
              x="80"
              y="0"
              width="16"
              height="36"
              rx="4"
            />
          </g>
        </svg>
      </header>

      <form class="comb-tasks-search" role="search" @submit.prevent>
        <label class="comb-tasks-search__field comb-tasks-search__field--main">
          <UiIcon name="search" :size="18" class="comb-tasks-search__icon" />
          <input
            ref="searchInput"
            v-model="filter.query"
            type="search"
            class="comb-tasks-search__input"
            placeholder="Найти задачу по названию, условию или тегу..."
            aria-label="Поиск задачи"
            autocomplete="off"
            @focus="searchFocused = true"
            @blur="searchFocused = false"
          />
          <kbd v-if="filter.query === '' && !searchFocused" class="comb-tasks-search__kbd"> / </kbd>
          <button
            v-if="filter.query !== ''"
            type="button"
            class="comb-tasks-search__clear"
            aria-label="Очистить поиск"
            @click="filter.query = ''"
          >
            <UiIcon name="close" :size="12" />
          </button>
        </label>

        <label class="comb-tasks-search__field comb-tasks-search__field--cat">
          <input
            v-model="filter.category"
            type="search"
            class="comb-tasks-search__input comb-tasks-search__input--sm"
            placeholder="Категория"
            aria-label="Фильтр по категории"
            autocomplete="off"
          />
          <button
            v-if="filter.category !== ''"
            type="button"
            class="comb-tasks-search__clear"
            aria-label="Очистить категорию"
            @click="filter.category = ''"
          >
            <UiIcon name="close" :size="12" />
          </button>
        </label>
      </form>

      <div v-if="categories.length > 0" class="comb-tasks-chips">
        <button
          type="button"
          class="comb-tasks-chips__item"
          :class="{ 'comb-tasks-chips__item--active': filter.category === '' }"
          @click="setCategory('')"
        >
          Все
        </button>
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="comb-tasks-chips__item"
          :class="{ 'comb-tasks-chips__item--active': filter.category === cat }"
          @click="setCategory(cat)"
        >
          {{ cat }}
        </button>
      </div>

      <p v-if="isReady" class="comb-tasks-main__count" aria-live="polite">
        {{ countSummary }}
      </p>

      <ul v-if="!isReady" class="comb-tasks-list" aria-label="Загрузка задач">
        <li v-for="n in 4" :key="n" class="comb-tasks-skeleton">
          <span class="comb-tasks-skeleton__line comb-tasks-skeleton__line--sm" />
          <span class="comb-tasks-skeleton__line comb-tasks-skeleton__line--title" />
          <span class="comb-tasks-skeleton__line" />
        </li>
      </ul>
      <UiEmptyState
        v-else-if="visibleTasks.length === 0"
        :text="
          isCombFilterEmpty(filter)
            ? 'В каталоге пока нет задач. Создайте первую в конструкторе!'
            : 'По заданным фильтрам ничего не нашлось.'
        "
      >
        <template v-if="!isCombFilterEmpty(filter)" #actions>
          <UiButton size="sm" @click="resetAllFilters">Сбросить фильтры</UiButton>
        </template>
      </UiEmptyState>

      <ul v-else class="comb-tasks-list">
        <li v-for="task in visibleTasks" :key="task.id">
          <CombTaskCard :task="task" :search-query="filter.query" :mark="getTaskMark(task.id)" />
        </li>
      </ul>

      <CombPaginationBar :pagination="pagination" @page="goToPage" @load-more="loadMoreAppend" />
    </main>

    <CombCatalogSidebarRight
      class="comb-tasks-page__right"
      :matching-count="allMatchingCount"
      :recent-tasks="recentTasks"
      :solved-ids="solvedIds"
      :pick-random="pickRandomMatchingTask"
      @clear-recent="clearRecentCombTasks"
    />

    <button
      v-if="showScrollTop"
      type="button"
      class="comb-tasks-page__top-btn"
      title="Наверх"
      aria-label="Наверх"
      @click="scrollToTop"
    >
      <UiIcon name="chevronUp" :size="18" />
    </button>
  </div>
</template>

<style scoped>
.comb-tasks-page {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  min-height: 100%;
  background: var(--color-page);
  color: var(--color-text);
}

.comb-tasks-page__left,
.comb-tasks-main,
.comb-tasks-page__right {
  position: relative;
  z-index: 1;
}

.comb-tasks-page__left,
.comb-tasks-page__right {
  display: none;
}

.comb-tasks-main {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4);
}

.comb-tasks-main__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  user-select: none;
}

.comb-tasks-main__title {
  margin: 0;
  font-size: 30px;
  font-weight: 800;
}

.comb-tasks-main__subtitle {
  margin: 4px 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.comb-tasks-main__art {
  flex-shrink: 0;
  width: 162px;
  height: 54px;
  overflow: visible;
}

.comb-art__grid {
  fill: none;
  stroke: var(--color-border);
  stroke-width: 1.6;
  stroke-linecap: round;
}

.comb-art__route {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.comb-art__node {
  fill: var(--color-surface);
  stroke: var(--color-text-muted);
  stroke-width: 1.6;
}

.comb-art__node--on {
  fill: var(--color-accent-muted);
  stroke: var(--color-accent);
  stroke-width: 2;
}

.comb-art__node--accent {
  fill: color-mix(in srgb, var(--color-accent-secondary) 24%, var(--color-surface));
  stroke: var(--color-accent-secondary);
  stroke-width: 2;
}

.comb-art__token {
  fill: var(--color-accent-secondary);
  filter: drop-shadow(0 0 4px var(--color-accent-secondary));
}

.comb-art__tile {
  fill: var(--color-surface);
  stroke: var(--color-border);
  stroke-width: 1.6;
}

.comb-art__tile--on {
  fill: var(--color-accent-muted);
  stroke: var(--color-accent);
}

.comb-art__tile--accent {
  fill: color-mix(in srgb, var(--color-accent-secondary) 22%, var(--color-surface));
  stroke: var(--color-accent-secondary);
}

.comb-tasks-search {
  position: sticky;
  top: var(--space-2);
  z-index: 2;
  display: flex;
  gap: 2px;
  padding: 4px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  transition:
    border-color var(--duration) var(--ease-out),
    box-shadow var(--duration) var(--ease-out);
}

.comb-tasks-search:focus-within {
  border-color: var(--color-accent);
  box-shadow: var(--shadow-accent);
}

.comb-tasks-search__field {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
}

.comb-tasks-search__field:focus-within {
  background: var(--color-page);
}

.comb-tasks-search__field--main {
  flex: 1;
  min-width: 0;
}

.comb-tasks-search__field--cat {
  width: 210px;
  border-left: 1px solid var(--color-border);
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
}

.comb-tasks-search__icon {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

.comb-tasks-search__field:focus-within .comb-tasks-search__icon {
  color: var(--color-accent);
}

.comb-tasks-search__input {
  flex: 1;
  min-width: 0;
  height: 44px;
  padding: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-md);
}

.comb-tasks-search__input::-webkit-search-cancel-button {
  display: none;
}

.comb-tasks-search__input--sm {
  font-size: var(--font-size-sm);
}

.comb-tasks-search__kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border: 1px solid var(--color-border);
  border-bottom-width: 2px;
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text-muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  user-select: none;
}

.comb-tasks-search__clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--color-surface-hover);
  color: var(--color-text-muted);
  cursor: pointer;
}

.comb-tasks-search__clear:hover {
  color: var(--color-text);
}

.comb-tasks-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.comb-tasks-chips__item {
  padding: 4px 12px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.comb-tasks-chips__item:hover {
  border-color: var(--color-accent);
  color: var(--color-text);
}

.comb-tasks-chips__item--active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.comb-tasks-main__count {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.comb-tasks-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.comb-tasks-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.comb-tasks-skeleton__line {
  height: 12px;
  border-radius: 6px;
  background: var(--color-surface-hover);
}

.comb-tasks-skeleton__line--sm {
  width: 96px;
}

.comb-tasks-skeleton__line--title {
  width: 55%;
  height: 18px;
}

.comb-tasks-page__top-btn {
  position: fixed;
  right: var(--space-5);
  bottom: var(--space-5);
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-accent);
  box-shadow: var(--shadow-popover);
  cursor: pointer;
}

.comb-tasks-page__top-btn:hover {
  border-color: var(--color-accent);
}

@media (min-width: 1280px) {
  .comb-tasks-page {
    grid-template-columns: 220px minmax(0, 860px) 260px;
    justify-content: center;
    column-gap: var(--space-6);
    padding: 0 var(--space-4);
  }

  .comb-tasks-page__left,
  .comb-tasks-page__right {
    display: flex;
    align-self: start;
    margin-top: calc(var(--space-6) + 96px);
  }

  .comb-tasks-main {
    padding-right: 0;
    padding-left: 0;
  }

  .comb-tasks-chips {
    display: none;
  }
}

@media (max-width: 640px) {
  .comb-tasks-search {
    flex-direction: column;
  }

  .comb-tasks-search__field--cat {
    width: auto;
    border-top: 1px solid var(--color-border);
    border-left: none;
    border-radius: var(--radius-md);
  }

  .comb-tasks-main__art {
    display: none;
  }
}
</style>
