<script setup lang="ts">
import { computed } from "vue";
import {
  readinessMood,
  readinessShare,
  RING_RADIUS,
  ringLength,
  ringOffset,
} from "../../model/readinessRing";
import type { ReadinessItem, ReadinessTarget } from "../../model/taskDraft";

const props = defineProps<{
  items: ReadinessItem[];
  summary: string;
  isReady: boolean;
  isPinged: boolean;
}>();
const emit = defineEmits<{ open: [target: ReadinessTarget] }>();

const ringDash = ringLength(RING_RADIUS);
const share = computed(() => readinessShare(props.items));
const ringShift = computed(() => ringOffset(share.value.percent, RING_RADIUS));
</script>

<template>
  <section
    class="constructor__readiness"
    :class="{
      'constructor__readiness--ready': isReady,
      'constructor__readiness--ping': isPinged,
    }"
    aria-labelledby="constructor-readiness-title"
  >
    <div class="constructor__readiness-head">
      <div class="constructor__ring">
        <svg viewBox="0 0 84 84" aria-hidden="true">
          <circle class="constructor__ring-track" cx="42" cy="42" :r="RING_RADIUS" />
          <circle
            class="constructor__ring-bar"
            cx="42"
            cy="42"
            :r="RING_RADIUS"
            :stroke-dasharray="ringDash"
            :stroke-dashoffset="ringShift"
          />
        </svg>
        <span :key="share.percent" class="constructor__ring-value"> {{ share.percent }}% </span>
      </div>
      <div>
        <h2 id="constructor-readiness-title" class="constructor__readiness-title">
          Готовность задачи
        </h2>
        <span class="constructor__readiness-mood">{{ readinessMood(share) }}</span>
      </div>
    </div>
    <ul class="constructor__readiness-list">
      <li v-for="item in items" :key="item.text">
        <button
          type="button"
          class="constructor__readiness-item"
          :class="{ 'constructor__readiness-item--done': item.isDone }"
          @click="emit('open', item.target)"
        >
          <svg
            v-if="item.isDone"
            class="constructor__readiness-icon"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path d="M3 8.5 L6.5 12 L13 4.5" pathLength="1" />
          </svg>
          <svg v-else class="constructor__readiness-icon" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="5.5" />
          </svg>
          <span>{{ item.text }}</span>
        </button>
      </li>
    </ul>
    <p class="constructor__readiness-summary">
      {{ summary }}
    </p>
  </section>
</template>

<style scoped src="./ReadinessPanel.css"></style>
