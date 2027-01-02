<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { draftTabs, tabIsDone, type ConstructorTab, type TaskDraft } from "../../model/taskDraft";

const props = defineProps<{ draft: TaskDraft }>();
const activeTab = defineModel<ConstructorTab>({ required: true });

const tabs = computed(() => draftTabs(props.draft));
const slider = ref({ x: 0, width: 0 });
const buttons = new Map<string, HTMLElement>();

function setButton(id: string, element: Element | ComponentPublicInstance | null) {
  if (element instanceof HTMLElement) {
    buttons.set(id, element);
  } else {
    buttons.delete(id);
  }
}

function placeSlider() {
  const button = buttons.get(activeTab.value);
  if (button !== undefined) {
    slider.value = { x: button.offsetLeft, width: button.offsetWidth };
  }
}

watch(tabs, (newTabs) => {
  if (!newTabs.some((tab) => tab.id === activeTab.value)) {
    activeTab.value = "main";
  }
  nextTick(placeSlider);
});

watch(activeTab, () => {
  nextTick(placeSlider);
});

onMounted(() => {
  nextTick(placeSlider);
  window.addEventListener("resize", placeSlider);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", placeSlider);
});
</script>

<template>
  <nav class="constructor__tabs" role="tablist" aria-label="Части задачи">
    <span
      class="constructor__tab-slider"
      :style="{ transform: 'translateX(' + slider.x + 'px)', width: slider.width + 'px' }"
    />
    <button
      v-for="tab in tabs"
      :id="'constructor-tab-' + tab.id"
      :key="tab.id"
      :ref="(element) => setButton(tab.id, element)"
      type="button"
      role="tab"
      class="constructor__tab"
      :class="{ 'constructor__tab--active': activeTab === tab.id }"
      :aria-selected="activeTab === tab.id"
      :aria-controls="'constructor-panel-' + tab.id"
      @click="activeTab = tab.id"
    >
      <svg
        v-if="tab.id === 'student'"
        class="constructor__tab-icon"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="M1.5 8 C4 3.5, 12 3.5, 14.5 8 C12 12.5, 4 12.5, 1.5 8 Z" />
        <circle cx="8" cy="8" r="2" />
      </svg>
      <svg
        v-else-if="tabIsDone(draft, tab.id)"
        :key="'done-' + tab.id"
        class="constructor__tab-icon constructor__tab-icon--done"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6.5" />
        <path d="M5 8.2 L7.2 10.4 L11 6" />
      </svg>
      <svg v-else class="constructor__tab-icon" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" stroke-dasharray="3 2.2" />
      </svg>
      {{ tab.title }}
    </button>
  </nav>
</template>

<style scoped src="./ConstructorTabs.css"></style>
