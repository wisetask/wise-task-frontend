<script setup lang="ts">
import { ref } from "vue";
import { useDismiss } from "@/shared/lib/useDismiss";
import { UiButton } from "@/shared/ui";
import type { AlgorithmInfo } from "../../lib/catalog";

defineProps<{ info: AlgorithmInfo }>();

const root = ref<HTMLElement | null>(null);
const isOpen = ref(false);

function close() {
  isOpen.value = false;
}

useDismiss(root, close);
</script>

<template>
  <header ref="root" class="intro">
    <h2 id="algorithm-title" class="intro__name">{{ info.title }}</h2>
    <span class="intro__cost">Сложность: {{ info.cost }}</span>
    <UiButton size="sm" :aria-expanded="isOpen" @click="isOpen = !isOpen">
      Как он работает
    </UiButton>
    <p v-if="isOpen" class="intro__about">{{ info.about }}</p>
  </header>
</template>

<style scoped src="./AlgorithmIntro.css"></style>
