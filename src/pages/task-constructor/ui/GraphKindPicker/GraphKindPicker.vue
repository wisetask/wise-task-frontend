<script setup lang="ts">
import { DIRECTION_TITLES, DIRECTIONS, type GraphDirection } from "@/widgets/graph-editor";

const chosen = defineModel<GraphDirection>({ required: true });
</script>

<template>
  <fieldset class="constructor__kinds">
    <legend class="constructor__kinds-title">Вид графа</legend>
    <div class="constructor__kind-list">
      <label
        v-for="direction in DIRECTIONS"
        :key="direction"
        class="constructor__kind"
        :class="{ 'constructor__kind--active': direction === chosen }"
      >
        <input
          type="radio"
          name="constructor-graph-kind"
          class="constructor__kind-input"
          :value="direction"
          :checked="direction === chosen"
          @change="chosen = direction"
        />
        <svg class="constructor__kind-picture" viewBox="0 0 48 28" aria-hidden="true">
          <template v-if="direction === 'undirected'">
            <path d="M9 14 H39" />
            <circle cx="8" cy="14" r="4.5" />
            <circle cx="40" cy="14" r="4.5" />
          </template>
          <template v-else-if="direction === 'directed'">
            <path d="M9 14 H34 M29 9 L35 14 L29 19" />
            <circle cx="8" cy="14" r="4.5" />
            <circle cx="40" cy="14" r="4.5" />
          </template>
          <template v-else>
            <path d="M9 7 H39" />
            <path d="M9 21 H34 M30 17.5 L35 21 L30 24.5" />
            <circle cx="8" cy="7" r="3.5" />
            <circle cx="40" cy="7" r="3.5" />
            <circle cx="8" cy="21" r="3.5" />
            <circle cx="40" cy="21" r="3.5" />
          </template>
        </svg>
        <span>{{ DIRECTION_TITLES[direction] }}</span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped src="./GraphKindPicker.css"></style>
