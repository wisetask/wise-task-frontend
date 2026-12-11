<script setup lang="ts">
import { computed, ref } from "vue";
import type { Graph } from "@/entities/graph";
import { usePlugins } from "@/features/task-conditions";
import { UiButton, UiSelect } from "@/shared/ui";
import { choosablePlugins, pluginOptions } from "../../lib/pluginChoices";
import { useRunPlugin } from "../../model/useRunPlugin";

const props = defineProps<{ graph: Graph }>();

const { plugins } = usePlugins();
const { answer, errorText, running, run, reset } = useRunPlugin();
const pluginId = ref("");

const choices = computed(() => choosablePlugins(plugins.value, props.graph.isDirected));
const options = computed(() => pluginOptions(choices.value));
const chosen = computed(() => choices.value.find((plugin) => plugin.id === pluginId.value));

function onRun() {
  const plugin = chosen.value;
  if (plugin === undefined) {
    return;
  }
  run(plugin.id, plugin.pluginType, [props.graph]);
}
</script>

<template>
  <section class="plugin-on-graph" aria-labelledby="plugin-on-graph-title">
    <h2 id="plugin-on-graph-title" class="plugin-on-graph__title">Посчитать плагином</h2>
    <p class="plugin-on-graph__lead">
      Выберите плагин — сервер запустит его на этом графе и покажет ответ. Например, хроматическое
      число или есть ли в графе гамильтонов цикл.
    </p>
    <p v-if="choices.length === 0" class="plugin-on-graph__lead">
      Для такого вида графа одобренных плагинов пока нет.
    </p>
    <template v-else>
      <UiSelect v-model="pluginId" label="Плагин" :options="options" @update:model-value="reset" />
      <p v-if="chosen !== undefined && chosen.description !== ''" class="plugin-on-graph__lead">
        {{ chosen.description }}
      </p>
      <div>
        <UiButton
          variant="primary"
          :loading="running"
          :disabled="chosen === undefined"
          @click="onRun"
        >
          Запустить
        </UiButton>
      </div>
    </template>
    <p
      v-if="answer !== null"
      class="plugin-on-graph__answer"
      :class="'plugin-on-graph__answer--' + answer.tone"
      role="status"
    >
      {{ answer.text }}
    </p>
    <p v-if="errorText !== ''" class="plugin-on-graph__error" role="alert">{{ errorText }}</p>
  </section>
</template>

<style scoped src="./PluginOnGraph.css"></style>
