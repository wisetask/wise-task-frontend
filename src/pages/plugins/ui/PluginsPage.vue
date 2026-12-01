<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { useUserStore } from "@/entities/user";
import { pluginTypeTitle } from "@/features/task-conditions";
import { motionAllowed } from "@/shared/lib/motion";
import { UiButton, UiSegmented, UiTextField } from "@/shared/ui";
import { graphTypeTitle, type AdminPlugin, type PluginInput } from "../lib/pluginForm";
import {
  canManage,
  emptyFilter,
  filterPlugins,
  pluginErrorMessage,
  sortPlugins,
  STATUS_FILTER_OPTIONS,
  TYPE_FILTER_OPTIONS,
  waitingCount,
  type PluginFilter,
} from "../lib/pluginList";
import { usePluginList } from "../model/usePluginList";
import PluginDetails from "./PluginDetails.vue";
import PluginFormPanel from "./PluginFormPanel.vue";

type PanelMode = "empty" | "details" | "create" | "edit";

const list = usePluginList();
const userStore = useUserStore();
const filter = ref<PluginFilter>(emptyFilter());
const selectedId = ref("");
const mode = ref<PanelMode>("empty");
const saving = ref(false);
const saveError = ref("");
const notice = ref("");
const panel = ref<HTMLElement | null>(null);

const userId = computed(() => (userStore.user === null ? "" : userStore.user.id));
const isAdmin = computed(() => userStore.user !== null && userStore.user.role === "ADMIN");
const shown = computed(() =>
  sortPlugins(filterPlugins(list.plugins.value, filter.value, userId.value)),
);
const waiting = computed(() => waitingCount(list.plugins.value));
const selected = computed<AdminPlugin | null>(() => {
  for (const plugin of list.plugins.value) {
    if (plugin.id === selectedId.value) {
      return plugin;
    }
  }
  return null;
});
const loadError = computed(() => pluginErrorMessage(list.error.value, "загрузить плагины"));
const filterIsEmpty = computed(
  () => filter.value.text === "" && filter.value.type === "all" && filter.value.status === "all",
);

onMounted(() => {
  list.load();
});

async function showPanel() {
  await nextTick();
  if (panel.value === null || window.innerWidth > 960) {
    return;
  }
  panel.value.scrollIntoView({ behavior: motionAllowed() ? "smooth" : "auto", block: "start" });
}

function select(plugin: AdminPlugin) {
  selectedId.value = plugin.id;
  mode.value = "details";
  notice.value = "";
  showPanel();
}

function openCreate() {
  selectedId.value = "";
  saveError.value = "";
  notice.value = "";
  mode.value = "create";
  showPanel();
}

function openEdit() {
  saveError.value = "";
  mode.value = "edit";
}

function closeForm() {
  mode.value = selected.value === null ? "empty" : "details";
}

async function onSave(input: PluginInput) {
  saving.value = true;
  saveError.value = "";
  try {
    await list.save(input);
    let text =
      input.id === null ? "Плагин загружен и прошёл проверку на графе." : "Плагин заменён.";
    if (isAdmin.value) {
      text = text + " Одобрите его, чтобы он появился в конструкторе.";
    } else {
      text = text + " В конструкторе он появится после одобрения администратором.";
    }
    notice.value = text;
    if (input.id !== null) {
      mode.value = "details";
    } else {
      mode.value = "empty";
    }
  } catch (caught) {
    saveError.value = pluginErrorMessage(caught, "сохранить плагин");
  } finally {
    saving.value = false;
  }
}

function onRemoved() {
  selectedId.value = "";
  mode.value = "empty";
  notice.value = "Плагин удалён.";
}

function resetFilter() {
  filter.value = emptyFilter();
}
</script>

<template>
  <main class="plugins">
    <header class="plugins__head">
      <div class="plugins__intro">
        <h1 class="plugins__title">Плагины</h1>
        <p class="plugins__lead">
          Плагины проверяют ответы студентов: считают свойство графа, число или строят новый граф.
          Загрузить плагин может любой автор, а в конструкторе задач он появляется после одобрения
          администратором.
        </p>
      </div>
      <UiButton variant="primary" @click="openCreate">Новый плагин</UiButton>
    </header>

    <section class="plugins__filters" aria-label="Фильтры">
      <UiTextField
        v-model="filter.text"
        class="plugins__search"
        label="Поиск"
        placeholder="Название, категория или автор"
      />
      <UiSegmented v-model="filter.type" :options="TYPE_FILTER_OPTIONS" label="Тип плагина" />
      <UiSegmented v-model="filter.status" :options="STATUS_FILTER_OPTIONS" label="Состояние" />
    </section>

    <p v-if="notice !== ''" class="plugins__notice" role="status">{{ notice }}</p>

    <div class="plugins__work">
      <section class="plugins__list" aria-label="Список плагинов">
        <p v-if="isAdmin && waiting > 0 && !list.loading.value" class="plugins__waiting">
          Ждут одобрения: {{ waiting }}
        </p>

        <ul v-if="list.loading.value && list.plugins.value.length === 0" class="plugins__items">
          <li v-for="index in 5" :key="index" class="plugins__skeleton" aria-hidden="true" />
        </ul>

        <div v-else-if="loadError !== ''" class="plugins__state" role="alert">
          <p>{{ loadError }}</p>
          <UiButton @click="list.load()">Повторить</UiButton>
        </div>

        <div v-else-if="shown.length === 0" class="plugins__state">
          <p v-if="filterIsEmpty">Плагинов пока нет. Загрузите первый.</p>
          <p v-else>Ничего не нашли.</p>
          <UiButton v-if="!filterIsEmpty" @click="resetFilter">Сбросить фильтры</UiButton>
        </div>

        <ul v-else class="plugins__items plugins__items--scroll">
          <li v-for="plugin in shown" :key="plugin.id">
            <button
              type="button"
              class="plugins__item"
              :class="{ 'plugins__item--active': plugin.id === selectedId && mode !== 'create' }"
              :aria-current="plugin.id === selectedId ? 'true' : undefined"
              @click="select(plugin)"
            >
              <span class="plugins__item-top">
                <span class="plugins__item-name">{{ plugin.name }}</span>
                <span
                  class="plugins__badge"
                  :class="plugin.isValid ? 'plugins__badge--valid' : 'plugins__badge--waiting'"
                >
                  {{ plugin.isValid ? "Одобрен" : "Ждёт" }}
                </span>
              </span>
              <span class="plugins__item-meta">
                {{ plugin.category }}, {{ pluginTypeTitle(plugin.pluginType).toLowerCase() }},
                {{ graphTypeTitle(plugin.graphType).toLowerCase() }}
              </span>
            </button>
          </li>
        </ul>
      </section>

      <section ref="panel" class="plugins__panel" aria-live="polite">
        <PluginFormPanel
          v-if="mode === 'create'"
          :key="'create'"
          :plugin="null"
          :saving="saving"
          :error-text="saveError"
          @save="onSave"
          @cancel="closeForm"
        />
        <PluginFormPanel
          v-else-if="mode === 'edit' && selected !== null"
          :key="'edit-' + selected.id"
          :plugin="selected"
          :saving="saving"
          :error-text="saveError"
          @save="onSave"
          @cancel="closeForm"
        />
        <PluginDetails
          v-else-if="mode === 'details' && selected !== null"
          :plugin="selected"
          :can-approve="isAdmin"
          :can-manage="canManage(selected, userId, isAdmin)"
          :approve="list.approve"
          :remove="list.remove"
          :check-implementation="list.checkImplementation"
          @edit="openEdit"
          @removed="onRemoved"
        />
        <div v-else class="plugins__hint">
          <p v-if="isAdmin">Выберите плагин слева, чтобы посмотреть его, одобрить или заменить.</p>
          <p v-else>
            Выберите плагин слева, чтобы посмотреть его. Свои плагины можно заменить или удалить.
          </p>
          <p>Чтобы добавить проверку, нажмите «Новый плагин» и загрузите jar.</p>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.plugins {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 80rem;
  margin: 0 auto;
  padding: var(--space-5) var(--space-4) var(--space-6);
}

.plugins__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
}

.plugins__intro {
  display: grid;
  gap: var(--space-1);
}

.plugins__title {
  margin: 0;
  font-size: var(--font-size-xl);
}

.plugins__lead {
  max-width: 62ch;
  margin: 0;
  color: var(--color-text-muted);
}

.plugins__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-3);
}

.plugins__search {
  flex: 1 1 260px;
}

.plugins__notice {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--graph-green-stroke);
  border-radius: var(--radius-md);
  background: var(--graph-green-fill);
}

.plugins__work {
  display: grid;
  grid-template-columns: minmax(280px, 380px) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.plugins__list,
.plugins__panel {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.plugins__waiting {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.plugins__items {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.plugins__items--scroll {
  max-height: min(70vh, 760px);
  margin-right: calc(var(--space-2) * -1);
  padding-right: var(--space-2);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.plugins__panel {
  scroll-margin-top: var(--space-4);
}

.plugins__item {
  display: grid;
  gap: 4px;
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.plugins__item:hover {
  background: var(--color-surface-hover);
}

.plugins__item--active {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
}

.plugins__item:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.plugins__item-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
}

.plugins__item-name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.plugins__item-meta {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.plugins__badge {
  flex: none;
  padding: 1px var(--space-2);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.plugins__badge--valid {
  background: var(--graph-green-fill);
  color: var(--color-success);
}

.plugins__badge--waiting {
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.plugins__skeleton {
  height: 58px;
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  animation: plugins-pulse 1.2s ease-in-out infinite;
}

.plugins__state {
  display: grid;
  justify-items: start;
  gap: var(--space-2);
}

.plugins__state p,
.plugins__hint p {
  margin: 0;
}

.plugins__hint {
  display: grid;
  gap: var(--space-2);
  color: var(--color-text-muted);
}

@keyframes plugins-pulse {
  50% {
    opacity: 0.5;
  }
}

@media (max-width: 60rem) {
  .plugins__work {
    grid-template-columns: minmax(0, 1fr);
  }

  .plugins__items--scroll {
    max-height: 55vh;
  }
}
</style>
