<script setup lang="ts">
import { computed } from "vue";
import { UiSegmented, type UiSegmentedOption } from "@/shared/ui";
import { FILTER_TITLES, SOLUTION_FILTERS, type SolutionFilter } from "../../model/solutionList";

const OPTIONS: UiSegmentedOption[] = SOLUTION_FILTERS.map((value) => ({
  value,
  label: FILTER_TITLES[value],
}));

const query = defineModel<string>("query", { required: true });
const filter = defineModel<SolutionFilter>("filter", { required: true });

const selected = computed({
  get: () => filter.value,
  set: (value: string) => {
    const known = SOLUTION_FILTERS.find((item) => item === value);
    if (known !== undefined) {
      filter.value = known;
    }
  },
});
</script>

<template>
  <div class="solutions-toolbar">
    <label class="solutions-toolbar__search">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16 L20.5 20.5" />
      </svg>
      <input
        v-model="query"
        type="search"
        class="solutions-toolbar__input"
        placeholder="Найти задачу"
        aria-label="Название задачи"
        autocomplete="off"
      />
      <Transition name="solutions-pop">
        <button
          v-if="query !== ''"
          type="button"
          class="solutions-toolbar__clear"
          aria-label="Очистить поиск"
          @click="query = ''"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4 L12 12 M12 4 L4 12" />
          </svg>
        </button>
      </Transition>
    </label>
    <UiSegmented
      v-model="selected"
      class="solutions-toolbar__filter"
      :options="OPTIONS"
      label="Какие задачи показать"
    />
  </div>
</template>

<style scoped src="./SolutionsToolbar.css"></style>
