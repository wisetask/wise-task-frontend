<script setup lang="ts">
import { staggerDelay } from "@/shared/lib/stagger";

defineProps<{ categories: string[]; active: string }>();
const emit = defineEmits<{ pick: [category: string] }>();
</script>

<template>
  <div class="category-chips" aria-label="Частые категории">
    <button
      v-for="(category, index) in categories"
      :key="category"
      type="button"
      class="category-chips__chip"
      :class="{ 'category-chips__chip--active': active === category }"
      :aria-pressed="active === category"
      :style="{ animationDelay: staggerDelay(index, 35) }"
      @click="emit('pick', category)"
    >
      <svg
        v-if="active === category"
        class="category-chips__check"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
      </svg>
      {{ category }}
    </button>
  </div>
</template>

<style scoped src="./CategoryChips.css"></style>
