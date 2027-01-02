<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { attemptPlace } from "../../model/graphDiff";

const SHOWN_DOTS = 12;

const props = defineProps<{
  ids: string[];
  solved: Record<string, boolean>;
  currentId: string;
  place: NonNullable<ReturnType<typeof attemptPlace>>;
  compact: boolean;
}>();
const emit = defineEmits<{ go: [id: string | null] }>();

const shownIds = computed(() => {
  if (props.ids.length <= SHOWN_DOTS) {
    return props.ids;
  }
  const middle = props.place.index - Math.floor(SHOWN_DOTS / 2);
  const start = Math.max(0, Math.min(middle, props.ids.length - SHOWN_DOTS));
  return props.ids.slice(start, start + SHOWN_DOTS);
});
</script>

<template>
  <nav
    class="solution-page__nav"
    :class="{ 'solution-page__nav--compact': compact }"
    aria-label="Попытки по этой задаче"
  >
    <button
      type="button"
      class="solution-page__arrow"
      :disabled="place.previous === null"
      title="Предыдущая попытка (←)"
      aria-label="Предыдущая попытка"
      @click="emit('go', place.previous)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6 L9 12 L15 18" /></svg>
    </button>
    <div class="solution-page__nav-middle">
      <span class="solution-page__nav-text">
        Попытка {{ place.index + 1 }} из {{ place.total }}
      </span>
      <span class="solution-page__nav-dots">
        <RouterLink
          v-for="id in shownIds"
          :key="id"
          class="solution-page__nav-dot"
          :class="{
            'solution-page__nav-dot--ok': solved[id] === true,
            'solution-page__nav-dot--current': id === currentId,
          }"
          :to="{ name: 'solution', params: { id: id } }"
          :aria-label="'Попытка ' + (ids.indexOf(id) + 1)"
        />
      </span>
    </div>
    <button
      type="button"
      class="solution-page__arrow"
      :disabled="place.next === null"
      title="Следующая попытка (→)"
      aria-label="Следующая попытка"
      @click="emit('go', place.next)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 L15 12 L9 18" /></svg>
    </button>
  </nav>
</template>

<style scoped src="./SolutionNav.css"></style>
