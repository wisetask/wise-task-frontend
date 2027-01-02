<script setup lang="ts">
import { categoryStyle } from "@/shared/lib/categoryColor";
import { sideStaggerDelay } from "@/shared/lib/stagger";
import { UiSideCard } from "@/shared/ui";
import TaskMarkBadge from "../TaskMarkBadge/TaskMarkBadge.vue";

defineProps<{ categories: string[]; active: string }>();
const emit = defineEmits<{ pick: [category: string] }>();
</script>

<template>
  <aside aria-label="Категории">
    <p class="task-categories__title">Категории</p>
    <ul class="task-categories__list">
      <li class="task-categories__item" :style="{ animationDelay: sideStaggerDelay(0) }">
        <button
          type="button"
          class="task-categories__button"
          :class="{ 'task-categories__button--active': active === '' }"
          :aria-pressed="active === ''"
          @click="emit('pick', '')"
        >
          <svg class="task-categories__all" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="4" cy="4" r="2" />
            <circle cx="12" cy="4" r="2" />
            <circle cx="4" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
          </svg>
          Все задачи
        </button>
      </li>
      <li
        v-for="(category, index) in categories"
        :key="category"
        class="task-categories__item"
        :style="{ animationDelay: sideStaggerDelay(index + 1) }"
      >
        <button
          type="button"
          class="task-categories__button"
          :class="{ 'task-categories__button--active': active === category }"
          :style="categoryStyle(category)"
          :aria-pressed="active === category"
          :title="category"
          @click="emit('pick', category)"
        >
          <span class="task-categories__dot" aria-hidden="true" />
          <span class="task-categories__text">{{ category }}</span>
        </button>
      </li>
    </ul>
    <p class="task-categories__note">Самые частые среди загруженных задач</p>

    <UiSideCard class="task-categories__legend" title="Обозначения">
      <p class="task-categories__legend-row"><TaskMarkBadge mark="solved" /></p>
      <p class="task-categories__legend-row"><TaskMarkBadge mark="tried" /></p>
    </UiSideCard>
  </aside>
</template>

<style scoped src="./TaskCategories.css"></style>
