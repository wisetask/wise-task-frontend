<script setup lang="ts">
import { ref } from "vue";
import type { Graph } from "@/entities/graph";
import { GraphEditor, GraphRulesForm } from "@/widgets/graph-editor";
import { GraphLibraryPicker, type LibraryGraph } from "@/widgets/graph-library";
import type { TemplateId } from "../../model/graphTemplates";
import type { TaskDraft } from "../../model/taskDraft";
import TemplateDrawer from "../TemplateDrawer/TemplateDrawer.vue";

defineProps<{ canUseLibrary: boolean; compact: boolean }>();
const emit = defineEmits<{ template: [id: TemplateId]; library: [item: LibraryGraph] }>();
const draft = defineModel<TaskDraft>("draft", { required: true });
const templatesOpen = defineModel<boolean>("templatesOpen", { required: true });
const libraryOpen = defineModel<boolean>("libraryOpen", { required: true });
const editor = ref<InstanceType<typeof GraphEditor> | null>(null);

defineExpose({
  replaceGraph: (graph: Graph) => editor.value?.replaceGraph(graph),
  fitView: () => editor.value?.fitView(),
});
</script>

<template>
  <section :class="{ 'constructor__graph--compact': compact }">
    <div class="constructor__rules">
      <GraphRulesForm
        v-model="draft.rules"
        :show-direction="false"
        title="Изменяемые элементы в графе:"
      />
      <p class="constructor__rules-hint">
        Этот граф студент увидит в условии без изменений, а своё решение начнёт с его копии. Галочки
        задают, что можно менять в копии.
      </p>
      <button
        type="button"
        class="constructor__templates-toggle"
        :aria-expanded="templatesOpen"
        @click="
          templatesOpen = !templatesOpen;
          libraryOpen = false;
        "
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <rect x="2" y="2" width="5" height="5" rx="1" />
          <rect x="9" y="2" width="5" height="5" rx="1" />
          <rect x="2" y="9" width="5" height="5" rx="1" />
          <rect x="9" y="9" width="5" height="5" rx="1" />
        </svg>
        Шаблоны
      </button>
      <button
        v-if="canUseLibrary"
        type="button"
        class="constructor__templates-toggle"
        :aria-expanded="libraryOpen"
        @click="
          libraryOpen = !libraryOpen;
          templatesOpen = false;
        "
      >
        Из библиотеки
      </button>
    </div>
    <GraphLibraryPicker
      v-if="canUseLibrary && libraryOpen"
      class="constructor__library-picker"
      @select="emit('library', $event)"
    />
    <Transition name="constructor-drawer">
      <TemplateDrawer v-if="templatesOpen" @pick="emit('template', $event)" />
    </Transition>
    <GraphEditor ref="editor" v-model:graph="draft.graph" class="constructor__editor" analysis />
  </section>
</template>

<style scoped src="./GraphPanel.css"></style>
