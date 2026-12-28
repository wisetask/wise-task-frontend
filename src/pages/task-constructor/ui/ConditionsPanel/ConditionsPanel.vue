<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import {
  addCondition,
  conditionFromPlugin,
  PluginPicker,
  TaskConditionsEditor,
  type Plugin,
  type TaskCondition,
} from "@/features/task-conditions";
import { motionAllowed } from "@/shared/lib/motion";
import { UiButton } from "@/shared/ui";
import type { graphTypeInput } from "../../model/taskInput";

const props = defineProps<{
  plugins: Plugin[];
  graphType: ReturnType<typeof graphTypeInput>;
  incompatible: number[];
  isLoading: boolean;
  errorText: string;
}>();
const emit = defineEmits<{ retry: [] }>();
const conditions = defineModel<TaskCondition[]>("conditions", { required: true });

const checklist = ref<HTMLElement | null>(null);
const isPluginDragActive = ref(false);
const isConditionsDragOver = ref(false);

const usage = computed(() => {
  const counts: Record<string, number> = {};
  for (const { pluginId } of conditions.value) {
    counts[pluginId] = (counts[pluginId] ?? 0) + 1;
  }
  return counts;
});

async function showCard(index: number) {
  await nextTick();
  const card = checklist.value?.querySelectorAll(".condition")[index];
  if (typeof card?.scrollIntoView === "function") {
    card.scrollIntoView({ block: "nearest", behavior: motionAllowed() ? "smooth" : "auto" });
  }
}

function addPlugin(plugin: Plugin) {
  const next = addCondition(conditions.value, conditionFromPlugin(plugin));
  conditions.value = next;
  showCard(next.length - 1);
}

function addPluginAt(pluginId: string, index: number) {
  const plugin = props.plugins.find((item) => item.id === pluginId);
  if (plugin === undefined) {
    return;
  }
  const position = Math.max(0, Math.min(index, conditions.value.length));
  const next = conditions.value.slice();
  next.splice(position, 0, conditionFromPlugin(plugin));
  conditions.value = next;
  showCard(position);
}
</script>

<template>
  <section>
    <div class="constructor__conditions">
      <div class="constructor__catalog">
        <h2 class="constructor__side-title">Каталог проверок</h2>
        <div v-if="isLoading" class="constructor__skeletons">
          <p class="constructor__hint" role="status">Загружаем плагины…</p>
          <span v-for="index in 4" :key="index" class="constructor__skeleton" />
        </div>
        <div v-else-if="errorText !== ''" class="constructor__catalog-error">
          <p role="alert">Не удалось загрузить каталог: {{ errorText }}</p>
          <UiButton size="sm" @click="emit('retry')">Повторить</UiButton>
        </div>
        <PluginPicker
          v-else
          :plugins="plugins"
          :graph-type="graphType"
          :used="usage"
          @pick="addPlugin"
          @plugin-drag-start="isPluginDragActive = true"
          @plugin-drag-end="
            isPluginDragActive = false;
            isConditionsDragOver = false;
          "
        />
      </div>
      <div
        ref="checklist"
        class="constructor__checklist"
        :class="{
          'constructor__checklist--drag-over': isPluginDragActive || isConditionsDragOver,
        }"
      >
        <h2 class="constructor__side-title">Проверки задачи</h2>
        <p class="constructor__hint">
          Проверки идут по порядку. Студент видит только их названия, а текст ошибки — когда
          проверка не пройдёт.
        </p>
        <ul v-if="incompatible.length > 0" class="constructor__condition-warnings">
          <li v-for="number in incompatible" :key="number">
            Проверка {{ number }} не подходит для такого вида графа
          </li>
        </ul>
        <TaskConditionsEditor
          v-model="conditions"
          :drop-zone="checklist"
          @drag-over-change="isConditionsDragOver = $event"
          @drop-plugin="addPluginAt"
        />
      </div>
    </div>
  </section>
</template>

<style scoped src="./ConditionsPanel.css"></style>
