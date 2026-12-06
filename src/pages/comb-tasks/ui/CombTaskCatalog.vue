<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import type { TaskAst } from "@/entities/combinatorics";
import { UiIcon } from "@/shared/ui";

const props = defineProps<{
  tasks: TaskAst[];
  solvedIds: ReadonlySet<string>;
}>();

const route = useRoute();
const searchQuery = ref("");
const activeCategory = ref("");

const categories = computed(() => {
  const set = new Set<string>();
  for (const t of props.tasks) {
    if (t.metadata.category) set.add(t.metadata.category);
  }
  return Array.from(set);
});

const filteredTasks = computed(() => {
  const q = searchQuery.value.toLowerCase().trim();
  const cat = activeCategory.value;

  return props.tasks.filter((t) => {
    if (cat && t.metadata.category !== cat) return false;
    if (q && !t.metadata.name.toLowerCase().includes(q)) return false;
    return true;
  });
});

function isCurrent(id: string): boolean {
  return route.params.id === id;
}
</script>

<template>
  <aside class="comb-catalog" aria-label="Каталог задач">
    <div class="comb-catalog__head">
      <div class="comb-catalog__title-row">
        <h2 class="comb-catalog__title">Задачи</h2>
        <span class="comb-catalog__count">{{ filteredTasks.length }}</span>
      </div>

      <label class="comb-catalog__search">
        <UiIcon name="search" :size="16" class="comb-catalog__search-icon" />
        <input
          v-model="searchQuery"
          type="search"
          class="comb-catalog__input"
          placeholder="Найти задачу..."
          aria-label="Поиск задачи"
        />
        <button
          v-if="searchQuery !== ''"
          type="button"
          class="comb-catalog__clear"
          aria-label="Очистить поиск"
          @click="searchQuery = ''"
        >
          <UiIcon name="close" :size="12" />
        </button>
      </label>

      <div v-if="categories.length > 0" class="comb-catalog__chips">
        <button
          type="button"
          class="comb-catalog__chip"
          :class="{ 'comb-catalog__chip--active': activeCategory === '' }"
          @click="activeCategory = ''"
        >
          Все
        </button>
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="comb-catalog__chip"
          :class="{ 'comb-catalog__chip--active': activeCategory === cat }"
          @click="activeCategory = activeCategory === cat ? '' : cat"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <ul class="comb-catalog__list">
      <li v-for="task in filteredTasks" :key="task.id" class="comb-catalog__item">
        <RouterLink
          :to="{ name: 'comb-task', params: { id: task.id } }"
          class="comb-catalog__card"
          :class="{ 'comb-catalog__card--active': isCurrent(task.id) }"
        >
          <div class="comb-catalog__card-top">
            <span v-if="task.metadata.category" class="comb-catalog__badge">
              {{ task.metadata.category }}
            </span>

            <span v-if="solvedIds.has(task.id)" class="comb-catalog__solved">
              <UiIcon name="check" :size="12" />
              Решена
            </span>
          </div>

          <span class="comb-catalog__card-name">{{ task.metadata.name }}</span>
        </RouterLink>
      </li>

      <li v-if="filteredTasks.length === 0" class="comb-catalog__empty">Задачи не найдены</li>
    </ul>
  </aside>
</template>

<style scoped>
.comb-catalog {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 312px;
  height: 100%;
  border-right: 1px solid var(--color-border);
  background: var(--color-surface);
}

.comb-catalog__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.comb-catalog__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.comb-catalog__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 800;
}

.comb-catalog__count {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.comb-catalog__search {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--control-height-md);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.comb-catalog__search:focus-within {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 2px var(--color-accent-muted);
}

.comb-catalog__search-icon {
  color: var(--color-text-muted);
  transition: color var(--duration-fast) var(--ease-out);
}

.comb-catalog__search:focus-within .comb-catalog__search-icon {
  color: var(--color-accent);
}

.comb-catalog__input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
}

.comb-catalog__input::-webkit-search-cancel-button {
  display: none;
}

.comb-catalog__clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--color-surface-hover);
  color: var(--color-text-muted);
  cursor: pointer;
}

.comb-catalog__clear:hover {
  color: var(--color-text);
}

.comb-catalog__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.comb-catalog__chip {
  padding: 3px 10px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-page);
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.comb-catalog__chip:hover {
  border-color: var(--color-accent);
  color: var(--color-text);
}

.comb-catalog__chip--active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.comb-catalog__chip--active:hover {
  color: var(--color-on-accent);
}

.comb-catalog__list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-3);
  list-style: none;
  overflow-y: auto;
}

.comb-catalog__card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  text-decoration: none;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out),
    transform var(--duration) var(--ease-spring),
    box-shadow var(--duration) var(--ease-out);
}

.comb-catalog__card::before {
  content: "";
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--color-accent);
  transform: scaleY(0);
  transition: transform var(--duration) var(--ease-spring);
}

.comb-catalog__card:hover {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
  box-shadow: var(--shadow-card);
  transform: translateX(2px);
}

.comb-catalog__card:hover::before,
.comb-catalog__card--active::before {
  transform: scaleY(1);
}

.comb-catalog__card--active,
.comb-catalog__card--active:hover {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
}

.comb-catalog__card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.comb-catalog__badge {
  padding: 2px 7px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--color-accent) 16%, transparent);
  color: var(--color-accent);
  font-size: 11px;
  font-weight: 700;
}

.comb-catalog__solved {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-success) 16%, transparent);
  color: var(--color-success);
  font-size: 11px;
  font-weight: 700;
}

.comb-catalog__card-name {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--font-size-md);
  font-weight: 700;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.comb-catalog__empty {
  padding: var(--space-5);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  text-align: center;
}

@media (max-width: 768px) {
  .comb-catalog {
    width: 100%;
    height: 100%;
    max-height: none;
    border-right: none;
    border-bottom: none;
  }

  .comb-catalog__title-row {
    min-height: 36px;
    padding-left: 48px;
  }
}
</style>
