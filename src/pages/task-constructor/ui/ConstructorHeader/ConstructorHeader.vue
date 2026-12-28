<script setup lang="ts">
import { ref } from "vue";
import { requestTour } from "@/features/guided-tour";
import { UiButton, UiIconButton } from "@/shared/ui";
import type { ConstructorTab, TaskDraft } from "../../model/taskDraft";
import ConstructorTabs from "../ConstructorTabs/ConstructorTabs.vue";

defineProps<{
  draft: TaskDraft;
  title: string;
  status: string;
  buttonText: string;
  savePulse: number;
  isSaving: boolean;
  isReady: boolean;
  isSubmitting: boolean;
  canClear: boolean;
  compact: boolean;
}>();

const emit = defineEmits<{ clear: []; submit: [] }>();
const activeTab = defineModel<ConstructorTab>("tab", { required: true });
const isClearing = defineModel<boolean>("clearing", { required: true });
const saveButton = ref<InstanceType<typeof UiButton> | null>(null);

function getSaveButton(): HTMLElement | null {
  const element: unknown = saveButton.value?.$el;
  return element instanceof HTMLElement ? element : null;
}

defineExpose({ getSaveButton });
</script>

<template>
  <header class="constructor__header" :class="{ 'constructor__header--compact': compact }">
    <div class="constructor__heading">
      <h1 :key="title" class="constructor__title">{{ title }}</h1>
      <span class="constructor__status">
        <span
          :key="savePulse"
          class="constructor__save-dot"
          :class="{ 'constructor__save-dot--off': !isSaving }"
        />
        <span class="constructor__status-text">{{ status }}</span>
      </span>
    </div>
    <ConstructorTabs v-model="activeTab" :draft="draft" />

    <UiIconButton
      v-if="compact && !isClearing"
      class="constructor__help"
      label="Как пользоваться"
      @click="requestTour"
    >
      <svg class="constructor__icon" viewBox="0 0 16 16">
        <path d="M5.8 6 A2.3 2.3 0 1 1 8 8.6 V9.8 M8 12.2 V12.3" />
      </svg>
    </UiIconButton>
    <UiButton
      v-else-if="!compact"
      size="sm"
      variant="ghost"
      class="constructor__help"
      @click="requestTour"
    >
      Как пользоваться
    </UiButton>
    <div v-if="isClearing" class="constructor__actions" role="group" aria-label="Очистка черновика">
      <span class="constructor__confirm">Удалить всё и начать заново?</span>
      <UiButton variant="danger" size="sm" @click="emit('clear')">Да, очистить</UiButton>
      <UiButton size="sm" @click="isClearing = false">Отмена</UiButton>
    </div>
    <div v-else class="constructor__actions">
      <UiIconButton v-if="canClear && compact" label="Очистить черновик" @click="isClearing = true">
        <svg class="constructor__icon" viewBox="0 0 16 16">
          <path d="M3 4.5 H13 M6.5 4.5 V3 H9.5 V4.5 M4.5 4.5 L5 13 H11 L11.5 4.5" />
        </svg>
      </UiIconButton>
      <UiButton v-else-if="canClear" size="sm" @click="isClearing = true">
        Очистить черновик
      </UiButton>
      <UiButton
        ref="saveButton"
        variant="primary"
        size="sm"
        class="constructor__save"
        :class="{ 'constructor__save--ready': isReady }"
        :loading="isSubmitting"
        title="Ctrl+Enter"
        @click="emit('submit')"
      >
        {{ buttonText }}
      </UiButton>
    </div>
  </header>
</template>

<style scoped src="./ConstructorHeader.css"></style>
