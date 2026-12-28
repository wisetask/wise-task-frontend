<script setup lang="ts">
import { ref, watch } from "vue";
import { pluginTypeHint, pluginTypeTitle } from "@/features/task-conditions";
import { UiBadge, UiButton } from "@/shared/ui";
import { PluginRunner } from "@/widgets/plugin-runner";
import { graphTypeTitle, type AdminPlugin, type PickedJar } from "../lib/pluginForm";
import {
  canCheckImplementation,
  passedText,
  pluginErrorMessage,
  testRows,
  type TestRow,
} from "../lib/pluginList";
import type { ImplementationCheck } from "../model/usePluginList";
import JarPicker from "./JarPicker.vue";

const props = defineProps<{
  plugin: AdminPlugin;
  canApprove: boolean;
  canManage: boolean;
  approve: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  checkImplementation: (id: string, file: string) => Promise<ImplementationCheck>;
}>();

const emit = defineEmits<{ edit: []; removed: [] }>();

const busy = ref("");
const actionError = ref("");
const confirmDelete = ref(false);
const jar = ref<PickedJar | null>(null);
const rows = ref<TestRow[] | null>(null);
const checkError = ref("");

watch(
  () => props.plugin.id,
  () => {
    busy.value = "";
    actionError.value = "";
    confirmDelete.value = false;
    jar.value = null;
    rows.value = null;
    checkError.value = "";
  },
);

async function onApprove() {
  busy.value = "approve";
  actionError.value = "";
  try {
    await props.approve(props.plugin.id);
  } catch (caught) {
    actionError.value = pluginErrorMessage(caught, "одобрить плагин");
  } finally {
    busy.value = "";
  }
}

async function onDelete() {
  busy.value = "delete";
  actionError.value = "";
  try {
    await props.remove(props.plugin.id);
    emit("removed");
  } catch (caught) {
    actionError.value = pluginErrorMessage(caught, "удалить плагин");
    confirmDelete.value = false;
  } finally {
    busy.value = "";
  }
}

async function onCheck() {
  if (jar.value === null) {
    return;
  }
  busy.value = "check";
  checkError.value = "";
  rows.value = null;
  try {
    const result = await props.checkImplementation(props.plugin.id, jar.value.base64);
    rows.value = testRows(result.tests);
  } catch (caught) {
    checkError.value = pluginErrorMessage(caught, "проверить реализацию");
  } finally {
    busy.value = "";
  }
}

function onPick(picked: PickedJar) {
  jar.value = picked;
  rows.value = null;
  checkError.value = "";
}
</script>

<template>
  <article class="details" aria-labelledby="plugin-details-title">
    <header class="details__head">
      <UiBadge class="details__status" size="md" :tone="plugin.isValid ? 'success' : 'accent'">
        {{
          plugin.isValid
            ? "Одобрен — доступен в конструкторе задач"
            : "Ждёт одобрения администратора — в конструкторе его пока нет"
        }}
      </UiBadge>
      <h2 id="plugin-details-title" class="details__title">{{ plugin.name }}</h2>
      <p class="details__description">{{ plugin.description }}</p>
    </header>

    <dl class="details__facts">
      <div>
        <dt>Категория</dt>
        <dd>{{ plugin.category }}</dd>
      </div>
      <div>
        <dt>Возвращает</dt>
        <dd>{{ pluginTypeTitle(plugin.pluginType) }} — {{ pluginTypeHint(plugin.pluginType) }}</dd>
      </div>
      <div>
        <dt>Графы</dt>
        <dd>{{ graphTypeTitle(plugin.graphType) }}</dd>
      </div>
      <div>
        <dt>Где работает</dt>
        <dd>
          {{ plugin.isInternal ? "Встроен в сервер" : "Загруженный jar, запускается в контейнере" }}
          <code v-if="plugin.className !== ''">{{ plugin.className }}</code>
        </dd>
      </div>
      <div v-if="plugin.author !== ''">
        <dt>Автор</dt>
        <dd>{{ plugin.author }}</dd>
      </div>
    </dl>

    <div class="details__actions">
      <UiButton
        v-if="canApprove && !plugin.isValid"
        variant="primary"
        :loading="busy === 'approve'"
        :disabled="busy !== '' && busy !== 'approve'"
        @click="onApprove"
      >
        Одобрить
      </UiButton>
      <UiButton
        v-if="canManage && !plugin.isInternal"
        :disabled="busy !== ''"
        @click="emit('edit')"
      >
        Заменить jar
      </UiButton>
      <UiButton
        v-if="canManage && !confirmDelete"
        variant="danger-quiet"
        :disabled="busy !== ''"
        @click="confirmDelete = true"
      >
        Удалить
      </UiButton>
    </div>

    <div v-if="confirmDelete" class="details__confirm" role="alert">
      <span>
        Удалить «{{ plugin.name }}»? Задачи, где он стоит в условиях, перестанут проверяться.
        Отменить нельзя.
      </span>
      <UiButton variant="danger" size="sm" :loading="busy === 'delete'" @click="onDelete">
        Удалить
      </UiButton>
      <UiButton size="sm" :disabled="busy === 'delete'" @click="confirmDelete = false">
        Отмена
      </UiButton>
    </div>

    <p v-if="actionError !== ''" class="details__error" role="alert">{{ actionError }}</p>

    <section
      v-if="plugin.isValid || canManage"
      class="details__check"
      aria-labelledby="plugin-run-title"
    >
      <h3 id="plugin-run-title" class="details__check-title">Проверить на графе</h3>
      <p class="details__check-lead">
        Нарисуйте граф и запустите плагин — сервер вернёт его ответ. Так плагин можно проверить, не
        создавая задачу.
      </p>
      <PluginRunner
        :key="plugin.id"
        :plugin-id="plugin.id"
        :plugin-type="plugin.pluginType"
        :graph-type="plugin.graphType"
      />
    </section>

    <section
      v-if="canCheckImplementation(plugin.pluginType)"
      class="details__check"
      aria-labelledby="plugin-check-title"
    >
      <h3 id="plugin-check-title" class="details__check-title">Проверить реализацию</h3>
      <p class="details__check-lead">
        Загрузите jar со своей реализацией того же алгоритма. Класс в нём должен называться так же,
        как у этого плагина. Сервер прогонит обе версии на пяти случайных графах и сравнит ответы и
        время.
      </p>
      <JarPicker
        label="Jar с реализацией"
        :file-name="jar === null ? '' : jar.name"
        :file-size="jar === null ? 0 : jar.size"
        @pick="onPick"
      />
      <div>
        <UiButton
          :disabled="jar === null || (busy !== '' && busy !== 'check')"
          :loading="busy === 'check'"
          @click="onCheck"
        >
          Сравнить
        </UiButton>
      </div>
      <p v-if="checkError !== ''" class="details__error" role="alert">{{ checkError }}</p>
      <div v-if="rows !== null" class="details__results">
        <p class="details__summary" role="status">
          {{ rows.length === 0 ? "Сервер не вернул тестовых графов." : passedText(rows) }}
        </p>
        <table v-if="rows.length > 0" class="details__table">
          <thead>
            <tr>
              <th scope="col">Граф</th>
              <th scope="col">Ответ</th>
              <th scope="col">Эталон</th>
              <th scope="col">Время</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in rows"
              :key="row.index"
              :class="row.same ? 'details__row--same' : 'details__row--diff'"
            >
              <td>{{ row.index }}</td>
              <td>{{ row.result }}</td>
              <td>{{ row.expected }}</td>
              <td>{{ row.time }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </article>
</template>

<style scoped>
.details {
  display: grid;
  gap: var(--space-4);
}

.details__head {
  display: grid;
  gap: var(--space-1);
}

.details__status {
  justify-self: start;
}

.details__title {
  margin: 0;
  font-size: var(--font-size-lg);
}

.details__description {
  margin: 0;
  color: var(--color-text-muted);
}

.details__facts {
  display: grid;
  gap: var(--space-2);
  margin: 0;
}

.details__facts div {
  display: grid;
  grid-template-columns: 8.5rem minmax(0, 1fr);
  gap: var(--space-3);
}

.details__facts dt {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.details__facts dd {
  margin: 0;
}

.details__facts code {
  display: block;
  margin-top: 2px;
  font-size: var(--font-size-sm);
  overflow-wrap: anywhere;
}

.details__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.details__confirm {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--graph-red-stroke);
  border-radius: var(--radius-md);
  background: var(--graph-red-fill);
  font-size: var(--font-size-sm);
}

.details__error {
  margin: 0;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.details__check {
  display: grid;
  gap: var(--space-2);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.details__check-title {
  margin: 0;
  font-size: var(--font-size-md);
}

.details__check-lead {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.details__results {
  display: grid;
  gap: var(--space-2);
  overflow-x: auto;
}

.details__summary {
  margin: 0;
  font-weight: 600;
}

.details__table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.details__table th,
.details__table td {
  padding: 6px var(--space-2);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
}

.details__table th {
  color: var(--color-text-muted);
  font-weight: 400;
}

.details__row--diff td {
  background: var(--graph-red-fill);
}
</style>
