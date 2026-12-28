<script setup lang="ts">
import { ref } from "vue";
import { categoryStyle } from "@/shared/lib/categoryColor";
import { sideStaggerDelay } from "@/shared/lib/stagger";
import { UiSideCard } from "@/shared/ui";
import { useActiveIndicator } from "../../model/useActiveIndicator";

const props = defineProps<{ categories: string[]; active: string; hovered: string }>();
const emit = defineEmits<{ pick: [category: string] }>();

const list = ref<HTMLElement | null>(null);
const indicator = useActiveIndicator(list, ".solution-categories__button--active", () => [
  props.active,
  props.categories,
]);
</script>

<template>
  <aside aria-label="Категории">
    <p class="solution-categories__title">Категории</p>
    <ul ref="list" class="solution-categories__list">
      <span
        class="solution-categories__indicator"
        :class="{ 'solution-categories__indicator--shown': indicator.visible }"
        :style="{ top: indicator.top + 'px', height: indicator.height + 'px' }"
        aria-hidden="true"
      />
      <li class="solution-categories__item" :style="{ animationDelay: sideStaggerDelay(0) }">
        <button
          type="button"
          class="solution-categories__button"
          :class="{ 'solution-categories__button--active': active === '' }"
          :aria-pressed="active === ''"
          @click="emit('pick', '')"
        >
          <svg class="solution-categories__all" viewBox="0 0 16 16" aria-hidden="true">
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
        class="solution-categories__item"
        :style="{ animationDelay: sideStaggerDelay(index + 1) }"
      >
        <button
          type="button"
          class="solution-categories__button"
          :class="{
            'solution-categories__button--active': active === category,
            'solution-categories__button--glow': hovered === category && active !== category,
          }"
          :style="categoryStyle(category)"
          :aria-pressed="active === category"
          :title="category"
          @click="emit('pick', category)"
        >
          <span class="solution-categories__dot" aria-hidden="true" />
          <span class="solution-categories__text">{{ category }}</span>
        </button>
      </li>
    </ul>

    <UiSideCard class="solution-categories__legend" title="Обозначения">
      <p class="solution-categories__legend-row">
        <span class="solution-categories__sample solution-categories__sample--ok" />
        верная попытка
      </p>
      <p class="solution-categories__legend-row">
        <span class="solution-categories__sample solution-categories__sample--fail" />
        неверная попытка
      </p>
      <p class="solution-categories__legend-row">
        <span class="solution-categories__sample solution-categories__sample--last" />
        последняя попытка
      </p>
    </UiSideCard>
  </aside>
</template>

<style scoped src="./SolutionCategories.css"></style>
