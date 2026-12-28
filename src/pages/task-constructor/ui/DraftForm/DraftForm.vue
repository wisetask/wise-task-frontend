<script setup lang="ts">
import { computed } from "vue";
import { UiTextArea, UiTextField } from "@/shared/ui";
import { withDirection } from "@/widgets/graph-editor";
import { categoryIdeas } from "../../model/suggestions";
import { forbiddenCharsError, type TaskDraft } from "../../model/taskDraft";
import DraftSwitch from "../DraftSwitch/DraftSwitch.vue";
import GraphKindPicker from "../GraphKindPicker/GraphKindPicker.vue";

defineProps<{ pinged: string }>();
const emit = defineEmits<{ ping: [target: string] }>();
const draft = defineModel<TaskDraft>("draft", { required: true });

const ideas = computed(() => categoryIdeas(draft.value.category));
const direction = computed({
  get: () => draft.value.rules.direction,
  set: (value) => {
    draft.value.rules = withDirection(draft.value.rules, value);
  },
});

function pickIdea(idea: string) {
  draft.value.category = idea;
  emit("ping", "category");
}
</script>

<template>
  <div class="constructor__sheet">
    <div
      class="constructor__field"
      :class="{ 'constructor__field--ping': pinged === 'name' }"
      data-field="name"
    >
      <UiTextField
        v-model="draft.name"
        label="Название"
        :error="forbiddenCharsError(draft.name)"
        required
      />
    </div>
    <div
      class="constructor__field"
      :class="{ 'constructor__field--ping': pinged === 'category' }"
      data-field="category"
    >
      <UiTextField
        v-model="draft.category"
        label="Категория"
        hint="Например, «Деревья» или «Раскраска»"
        required
      />
      <div
        v-if="ideas.length > 0"
        class="constructor__ideas"
        role="group"
        aria-label="Готовые категории"
      >
        <button
          v-for="(idea, index) in ideas"
          :key="idea"
          type="button"
          class="constructor__idea"
          :style="{ '--index': String(index) }"
          @click="pickIdea(idea)"
        >
          {{ idea }}
        </button>
      </div>
    </div>
    <div
      class="constructor__field"
      :class="{ 'constructor__field--ping': pinged === 'description' }"
      data-field="description"
    >
      <UiTextArea
        v-model="draft.description"
        label="Формулировка задачи"
        :error="forbiddenCharsError(draft.description)"
        :rows="5"
        required
      />
    </div>

    <GraphKindPicker v-model="direction" />

    <div class="constructor__switches">
      <DraftSwitch v-model="draft.hasGraph" title="Граф задан">
        Граф будет в условии, а решение студента начнётся с копии этого графа. Нарисовать граф и
        выбрать изменяемые элементы — на вкладке «Граф».
      </DraftSwitch>
      <DraftSwitch v-model="draft.isPublic" title="Публичная задача" />
    </div>
  </div>
</template>

<style scoped src="./DraftForm.css"></style>
