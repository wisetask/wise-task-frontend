<script setup lang="ts">
import { computed } from "vue";
import { UiButton, UiIcon } from "@/shared/ui";
import type { PaginationState } from "../model/combTaskList";

const props = defineProps<{
  pagination: PaginationState;
}>();

const emit = defineEmits<{
  page: [page: number];
  loadMore: [];
}>();

const pageNumbers = computed<Array<number | "...">>(() => {
  const total = props.pagination.totalPages;
  const current = props.pagination.page;
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "..."> = [1];
  if (current > 3) pages.push("...");
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
});
</script>

<template>
  <nav
    v-if="pagination.totalPages > 1"
    class="comb-pagination"
    aria-label="Навигация по страницам задач"
  >
    <UiButton
      v-if="pagination.hasNext"
      size="sm"
      class="comb-pagination__more"
      @click="emit('loadMore')"
    >
      Показать ещё
    </UiButton>

    <div class="comb-pagination__pages">
      <button
        type="button"
        class="comb-pagination__btn"
        :disabled="!pagination.hasPrev"
        aria-label="Предыдущая страница"
        @click="emit('page', pagination.page - 1)"
      >
        <UiIcon name="arrowLeft" :size="14" />
      </button>

      <template v-for="(item, idx) in pageNumbers" :key="idx">
        <span v-if="item === '...'" class="comb-pagination__dots">…</span>
        <button
          v-else
          type="button"
          class="comb-pagination__btn"
          :class="{ 'comb-pagination__btn--active': item === pagination.page }"
          :aria-current="item === pagination.page ? 'page' : undefined"
          @click="emit('page', item)"
        >
          {{ item }}
        </button>
      </template>

      <button
        type="button"
        class="comb-pagination__btn"
        :disabled="!pagination.hasNext"
        aria-label="Следующая страница"
        @click="emit('page', pagination.page + 1)"
      >
        <UiIcon name="arrowRight" :size="14" />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.comb-pagination {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding-top: var(--space-2);
  user-select: none;
}

.comb-pagination__pages {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.comb-pagination__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  padding: 0 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.comb-pagination__btn:hover:not(:disabled) {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
}

.comb-pagination__btn--active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.comb-pagination__btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.comb-pagination__dots {
  padding: 0 4px;
  color: var(--color-text-muted);
}
</style>
