<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from "vue";
import { useRouter } from "vue-router";
import { graphFileName, graphToFileText } from "@/entities/graph";
import { checkAccess, useUserStore } from "@/entities/user";
import { apolloClient } from "@/shared/api";
import { downloadText } from "@/shared/lib/downloadText";
import { UiBackLink, UiButton } from "@/shared/ui";
import { GraphCanvas } from "@/widgets/graph-editor";
import { DeleteLibraryGraph, loadLibraryGraph, type LibraryGraph } from "@/widgets/graph-library";
import { PluginOnGraph } from "@/widgets/plugin-runner";

const props = defineProps<{ id: string }>();
const router = useRouter();
const user = useUserStore();
const item = shallowRef<LibraryGraph | null>(null);
const loading = ref(true);
const loadFailed = ref(false);
const confirmDelete = ref(false);
const deleting = ref(false);
const deleteFailed = ref(false);
const canUse = computed(
  () => checkAccess(user.user, router.resolve({ name: "constructor" }).meta) === "allow",
);
const canDelete = computed(
  () => canUse.value && (user.user?.role === "ADMIN" || item.value?.authorId === user.user?.id),
);

async function load() {
  loading.value = true;
  loadFailed.value = false;
  try {
    item.value = await loadLibraryGraph(props.id);
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function download() {
  if (item.value === null) {
    return;
  }
  const graph = item.value.graph;
  downloadText(graphFileName(graph), graphToFileText(graph), "application/json");
}

async function remove() {
  if (item.value === null || !canDelete.value || !confirmDelete.value || deleting.value) {
    return;
  }
  deleting.value = true;
  deleteFailed.value = false;
  try {
    await apolloClient.mutate({
      mutation: DeleteLibraryGraph,
      variables: { id: item.value.id },
    });
    await router.push({ name: "graphs" });
  } catch {
    deleteFailed.value = true;
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <main class="graph-details">
    <UiBackLink :to="{ name: 'graphs' }">Библиотека графов</UiBackLink>
    <p v-if="loading" role="status">Загружаем граф…</p>
    <div v-else-if="loadFailed">
      <p role="alert">Не получилось загрузить граф.</p>
      <UiButton @click="load">Повторить</UiButton>
    </div>
    <h1 v-else-if="item === null">Граф не найден</h1>
    <section v-else class="graph-details__layout">
      <div>
        <h1>{{ item.title }}</h1>
        <dl class="graph-details__facts">
          <dt>Автор</dt>
          <dd>{{ item.authorName }}</dd>
          <dt>Вершин</dt>
          <dd>{{ item.vertexCount }}</dd>
          <dt>Рёбер</dt>
          <dd>{{ item.edgeCount }}</dd>
          <dt>Вид графа</dt>
          <dd v-if="item.graph.isDirected">Ориентированный</dd>
          <dd v-else>Неориентированный</dd>
        </dl>
        <div class="graph-details__actions">
          <UiButton
            v-if="canUse"
            variant="primary"
            :to="{ name: 'constructor', query: { graph: item.id } }"
          >
            Использовать в задаче
          </UiButton>
          <UiButton @click="download">Скачать</UiButton>
          <UiButton v-if="canDelete && !confirmDelete" @click="confirmDelete = true">
            Удалить
          </UiButton>
        </div>
        <div v-if="canDelete && confirmDelete" role="group" aria-label="Подтверждение удаления">
          <p>Удалить этот граф из библиотеки?</p>
          <div class="graph-details__actions">
            <UiButton :disabled="deleting" variant="danger" @click="remove">Удалить граф</UiButton>
            <UiButton
              :disabled="deleting"
              @click="
                confirmDelete = false;
                deleteFailed = false;
              "
            >
              Отмена
            </UiButton>
          </div>
          <p v-if="deleteFailed" role="alert">Не получилось удалить граф.</p>
        </div>
        <PluginOnGraph v-if="canUse" class="graph-details__plugin" :graph="item.graph" />
      </div>
      <GraphCanvas class="graph-details__canvas" :graph="item.graph" readonly pan-mode />
    </section>
  </main>
</template>

<style scoped>
.graph-details {
  width: min(100%, 76rem);
  margin-inline: auto;
  padding: var(--space-6);
}

.graph-details__layout {
  display: grid;
  grid-template-columns: minmax(14rem, 1fr) minmax(0, 2fr);
  gap: var(--space-6);
  margin-top: var(--space-4);
  overflow-wrap: anywhere;
}

.graph-details__facts {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-2) var(--space-4);
}

.graph-details__facts dt {
  color: var(--color-text-muted);
}

.graph-details__facts dd {
  margin: 0;
}

.graph-details__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.graph-details__plugin {
  margin-top: var(--space-5);
}

.graph-details__canvas {
  min-height: 26rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

@media (max-width: 48rem) {
  .graph-details__layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
