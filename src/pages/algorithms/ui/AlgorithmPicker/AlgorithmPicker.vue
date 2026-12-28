<script setup lang="ts">
import { computed, ref } from "vue";
import { useDismiss } from "@/shared/lib/useDismiss";
import { searchAlgorithms, type AlgorithmInfo } from "../../lib/catalog";

const props = defineProps<{ active: AlgorithmInfo; compact: boolean }>();
const emit = defineEmits<{ choose: [info: AlgorithmInfo] }>();

const root = ref<HTMLElement | null>(null);
const query = ref("");
const isOpen = ref(false);
const isListShown = computed(() => !props.compact || isOpen.value);
const groups = computed(() => searchAlgorithms(query.value));

function close() {
  isOpen.value = false;
}

function choose(info: AlgorithmInfo) {
  emit("choose", info);
  query.value = "";
  close();
}

function chooseFirst() {
  if (query.value.trim() !== "" && groups.value.length > 0) {
    choose(groups.value[0].items[0]);
  }
}

useDismiss(root, close);
</script>

<template>
  <nav ref="root" class="picker" :class="{ 'picker--compact': compact }" aria-label="Алгоритмы">
    <button
      v-if="compact"
      type="button"
      class="picker__toggle"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <span class="picker__toggle-text">
        <span class="picker__toggle-group">{{ active.group }}</span>
        {{ active.title }}
      </span>
      <svg class="picker__arrow" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 6 L8 10 L12 6" />
      </svg>
    </button>
    <div v-if="isListShown" class="picker__panel">
      <input
        v-model="query"
        type="search"
        class="picker__search"
        placeholder="Найти алгоритм"
        aria-label="Найти алгоритм"
        autocomplete="off"
        @keydown.enter="chooseFirst"
      />
      <p v-if="groups.length === 0" class="picker__empty">Такого алгоритма пока нет.</p>
      <div class="picker__groups">
        <section v-for="group in groups" :key="group.title" class="picker__group">
          <h2 class="picker__group-title">{{ group.title }}</h2>
          <button
            v-for="item in group.items"
            :key="item.id"
            type="button"
            class="picker__item"
            :class="{ 'picker__item--active': item.id === active.id }"
            :aria-current="item.id === active.id ? 'page' : undefined"
            @click="choose(item)"
          >
            {{ item.title }}
          </button>
        </section>
      </div>
    </div>
  </nav>
</template>

<style scoped src="./AlgorithmPicker.css"></style>
