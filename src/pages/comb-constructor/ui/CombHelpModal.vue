<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { AstNode } from "@/entities/combinatorics";
import { UiButton, UiIcon, UiSegmented } from "@/shared/ui";
import { cloneNode } from "../model/astFactories";
import {
  AST_DOC_GROUPS,
  AST_RECIPES,
  HELP_SECTIONS,
  SET_DOCS,
  SHORTCUT_DOCS,
  type HelpSectionId,
} from "../model/helpDocs";

const emit = defineEmits<{
  close: [];
  insertVerifier: [ast: AstNode, title: string];
}>();

const props = defineProps<{
  initialQuery?: string;
}>();

const activeSection = ref<HelpSectionId>("quickstart");
const query = ref(props.initialQuery ?? "");
const copiedKey = ref<string | null>(null);
const expandedSets = ref<Set<string>>(new Set());
const searchInput = ref<HTMLInputElement | null>(null);

const sectionOptions = HELP_SECTIONS.map((s) => ({
  value: s.id,
  label: s.shortLabel,
}));

const normalizedQuery = computed(() => query.value.trim().toLocaleLowerCase("ru"));
const isSearching = computed(() => normalizedQuery.value.length > 0);

function matchesQuery(...fields: Array<string | undefined>): boolean {
  const q = normalizedQuery.value;
  if (!q) return true;
  return fields.some((f) => f && f.toLocaleLowerCase("ru").includes(q));
}

const filteredSets = computed(() =>
  SET_DOCS.filter((item) =>
    matchesQuery(
      item.type,
      item.title,
      item.summary,
      item.itemFormat,
      item.cardinalityFormula,
      ...item.params.map((p) => `${p.name} ${p.desc}`),
    ),
  ),
);

const filteredAstGroups = computed(() =>
  AST_DOC_GROUPS.map((grp) => ({
    ...grp,
    items: grp.items.filter((item) =>
      matchesQuery(grp.title, item.type, item.signature, item.description, item.pitfall),
    ),
  })).filter((grp) => grp.items.length > 0),
);

const filteredRecipes = computed(() =>
  AST_RECIPES.filter((r) =>
    matchesQuery(r.title, r.badge, r.description, r.expectedSourceSet, JSON.stringify(r.ast)),
  ),
);

const filteredShortcuts = computed(() =>
  SHORTCUT_DOCS.filter((s) => matchesQuery(s.action, s.context, ...s.keys)),
);

const matchesQuickstart = computed(() =>
  matchesQuery("Как это работает концепция sourceSet item verifier true false перебор worker"),
);

const totalSearchHits = computed(
  () =>
    (matchesQuickstart.value ? 1 : 0) +
    filteredSets.value.length +
    filteredAstGroups.value.reduce((acc, g) => acc + g.items.length, 0) +
    filteredRecipes.value.length +
    filteredShortcuts.value.length,
);

function toggleSetExample(type: string) {
  const next = new Set(expandedSets.value);
  if (next.has(type)) next.delete(type);
  else next.add(type);
  expandedSets.value = next;
}

function copySnippet(key: string, text: string) {
  navigator.clipboard.writeText(text).then(() => {
    copiedKey.value = key;
    window.setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null;
    }, 1800);
  });
}

function handleInsertAst(ast: AstNode, title: string) {
  emit("insertVerifier", cloneNode(ast), title);
  emit("close");
}

function onGlobalKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.stopPropagation();
    if (query.value !== "") {
      query.value = "";
    } else {
      emit("close");
    }
  }
}

onMounted(() => {
  searchInput.value?.focus({ preventScroll: true });
  window.addEventListener("keydown", onGlobalKeyDown, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onGlobalKeyDown, true);
});
</script>

<template>
  <div class="comb-help" @click.self="emit('close')">
    <section
      class="comb-help__dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="comb-help-title"
    >
      <header class="comb-help__header">
        <h2 id="comb-help-title" class="comb-help__title">Справка по модели AST</h2>
        <input
          ref="searchInput"
          v-model="query"
          class="comb-help__search"
          type="search"
          placeholder="Поиск по узлам, параметрам, примерам..."
          aria-label="Поиск по справке"
        />
        <button
          type="button"
          class="comb-help__close"
          title="Закрыть (Esc)"
          aria-label="Закрыть"
          @click="emit('close')"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4 L12 12 M12 4 L4 12" />
          </svg>
        </button>
      </header>

      <div class="comb-help__subbar">
        <UiSegmented
          v-if="!isSearching"
          v-model="activeSection"
          label="Разделы справки"
          :options="sectionOptions"
        />
        <span v-else class="comb-help__search-count">
          Найдено: <b>{{ totalSearchHits }}</b>
        </span>
      </div>

      <div class="comb-help__body">
        <p v-if="isSearching && totalSearchHits === 0" class="comb-help__nothing">
          Ничего не найдено.
        </p>

        <!-- СУТЬ -->
        <div
          v-if="
            (!isSearching && activeSection === 'quickstart') || (isSearching && matchesQuickstart)
          "
          class="comb-help__stack"
        >
          <section class="doc-block">
            <h3 class="doc-block__heading">Как устроена задача</h3>
            <p class="doc-block__summary">
              Любая задача в конструкторе состоит из двух частей: генератора вариантов и проверки.
            </p>
            <table class="doc-table">
              <tbody>
                <tr>
                  <td class="doc-table__key"><span class="doc-id doc-id--set">sourceSet</span></td>
                  <td class="doc-table__val">
                    Генерирует все возможные исходы (руки карт, наборы чисел, слова). Каждый вариант
                    по очереди попадает в проверку под именем <code>item</code>.
                  </td>
                </tr>
                <tr>
                  <td class="doc-table__key"><span class="doc-id">verifier</span></td>
                  <td class="doc-table__val">
                    Функция-условие для одного <code>item</code>. Возвращает
                    <code>true</code> (подходит) или <code>false</code> (нет).
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section class="doc-block">
            <h3 class="doc-block__heading">Порядок действий</h3>
            <ol class="doc-steps">
              <li>
                На вкладке <strong>«Основное»</strong> заполните название, категорию и текст
                условия.
              </li>
              <li>В <code>sourceSet</code> выберите, из чего собирается <code>item</code>.</li>
              <li>
                В <code>verifier</code> соберите условие проверки или вставьте заготовку из вкладки
                «Примеры».
              </li>
              <li>На вкладке <strong>«Что увидит студент»</strong> проверьте формулу-ответ.</li>
            </ol>
          </section>
        </div>

        <!-- МНОЖЕСТВА -->
        <div
          v-if="
            (!isSearching && activeSection === 'sets') || (isSearching && filteredSets.length > 0)
          "
          class="comb-help__stack"
        >
          <section v-for="s in filteredSets" :key="s.type" class="doc-block">
            <div class="doc-block__head">
              <div class="doc-block__title-row">
                <code class="doc-id doc-id--set">{{ s.type }}</code>
                <h3 class="doc-block__title">{{ s.title }}</h3>
              </div>
              <div class="doc-block__actions">
                <button type="button" class="doc-btn" @click="toggleSetExample(s.type)">
                  {{ expandedSets.has(s.type) ? "Скрыть JSON" : "Показать JSON" }}
                </button>
                <button
                  type="button"
                  class="doc-btn"
                  @click="copySnippet(`set-${s.type}`, s.exampleJson)"
                >
                  <UiIcon :name="copiedKey === `set-${s.type}` ? 'check' : 'copy'" :size="12" />
                  <span>{{ copiedKey === `set-${s.type}` ? "Скопировано" : "Копировать" }}</span>
                </button>
              </div>
            </div>

            <p class="doc-block__summary">{{ s.summary }}</p>

            <table class="doc-table">
              <tbody>
                <tr v-for="p in s.params" :key="p.name">
                  <td class="doc-table__key">
                    <code>{{ p.name }}</code>
                  </td>
                  <td class="doc-table__val">{{ p.desc }}</td>
                </tr>
                <tr>
                  <td class="doc-table__key doc-table__key--meta">item</td>
                  <td class="doc-table__val">{{ s.itemFormat }}</td>
                </tr>
                <tr>
                  <td class="doc-table__key doc-table__key--meta">Мощность</td>
                  <td class="doc-table__val">{{ s.cardinalityFormula }}</td>
                </tr>
              </tbody>
            </table>

            <pre v-if="expandedSets.has(s.type)" class="doc-pre">{{ s.exampleJson }}</pre>
          </section>
        </div>

        <!-- УСЛОВИЯ AST -->
        <div
          v-if="
            (!isSearching && activeSection === 'ast') ||
            (isSearching && filteredAstGroups.length > 0)
          "
          class="comb-help__stack"
        >
          <section v-for="grp in filteredAstGroups" :key="grp.groupId" class="doc-block">
            <h3 class="doc-block__heading">{{ grp.title }}</h3>
            <table class="doc-table">
              <tbody>
                <tr v-for="node in grp.items" :key="node.type">
                  <td class="doc-table__key doc-table__key--ast">
                    <code class="doc-id">{{ node.type }}</code>
                    <div class="doc-sig">{{ node.signature }}</div>
                  </td>
                  <td class="doc-table__val">
                    <div>{{ node.description }}</div>
                    <div v-if="node.pitfall" class="doc-pitfall">{{ node.pitfall }}</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>

        <!-- ПРИМЕРЫ -->
        <div
          v-if="
            (!isSearching && activeSection === 'recipes') ||
            (isSearching && filteredRecipes.length > 0)
          "
          class="comb-help__stack"
        >
          <section v-for="recipe in filteredRecipes" :key="recipe.id" class="doc-block">
            <div class="doc-block__head">
              <div class="doc-block__title-row">
                <h3 class="doc-block__title">{{ recipe.title }}</h3>
                <span class="doc-badge">{{ recipe.badge }}</span>
              </div>
              <div class="doc-block__actions">
                <UiButton
                  size="sm"
                  @click="copySnippet(`rec-${recipe.id}`, JSON.stringify(recipe.ast, null, 2))"
                >
                  <UiIcon :name="copiedKey === `rec-${recipe.id}` ? 'check' : 'copy'" :size="13" />
                  <span>{{ copiedKey === `rec-${recipe.id}` ? "Скопировано" : "Копировать" }}</span>
                </UiButton>
                <UiButton
                  size="sm"
                  variant="primary"
                  @click="handleInsertAst(recipe.ast, recipe.title)"
                >
                  Вставить в верификатор
                </UiButton>
              </div>
            </div>

            <p class="doc-block__summary">{{ recipe.description }}</p>
            <p class="doc-meta">Ожидаемый <code>sourceSet</code>: {{ recipe.expectedSourceSet }}</p>

            <pre class="doc-pre">{{ JSON.stringify(recipe.ast, null, 2) }}</pre>
          </section>
        </div>

        <!-- КЛАВИШИ -->
        <div
          v-if="
            (!isSearching && activeSection === 'shortcuts') ||
            (isSearching && filteredShortcuts.length > 0)
          "
          class="comb-help__stack"
        >
          <section class="doc-block">
            <h3 class="doc-block__heading">Горячие клавиши</h3>
            <table class="doc-table">
              <tbody>
                <tr v-for="(row, idx) in filteredShortcuts" :key="idx">
                  <td class="doc-table__key doc-table__key--keys">
                    <kbd v-for="k in row.keys" :key="k" class="doc-kbd">{{ k }}</kbd>
                  </td>
                  <td class="doc-table__val">
                    {{ row.action }}
                    <span class="doc-ctx">({{ row.context }})</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.comb-help {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background: rgb(6 18 14 / 52%);
  backdrop-filter: blur(2px);
}

.comb-help__dialog {
  display: flex;
  flex-direction: column;
  width: min(880px, 100%);
  height: min(88vh, 860px);
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
}

.comb-help__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-3);
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border);
}

.comb-help__title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
}

.comb-help__search {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  font-size: 13px;
}

.comb-help__search:focus {
  border-color: var(--color-accent);
  outline: none;
}

.comb-help__close {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
}

.comb-help__close svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.comb-help__close:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.comb-help__subbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  padding: 8px 16px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface-muted);
}

.comb-help__search-count {
  color: var(--color-text-muted);
  font-size: 13px;
}

.comb-help__body {
  flex: 1;
  min-height: 0;
  padding: 16px;
  overflow-y: auto;
}

.comb-help__nothing {
  margin: 40px 0;
  color: var(--color-text-muted);
  font-size: 14px;
  text-align: center;
}

.comb-help__stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* Блок документации */
.doc-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
}

.doc-block__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.doc-block__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.doc-block__heading {
  margin: 0;
  color: var(--color-text);
  font-size: 14px;
  font-weight: 700;
}

.doc-block__title {
  margin: 0;
  color: var(--color-text);
  font-size: 14px;
  font-weight: 700;
}

.doc-block__actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.doc-block__summary {
  margin: 0;
  color: var(--color-text);
  font-size: 13.5px;
  line-height: 1.5;
}

.doc-meta {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 12.5px;
}

.doc-id {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.5px;
  font-weight: 700;
}

.doc-id--set {
  background: color-mix(in srgb, var(--color-success) 16%, transparent);
  color: var(--color-success);
}

.doc-badge {
  padding: 1px 7px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: 11.5px;
  font-weight: 600;
}

.doc-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.doc-btn:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

/* Таблица параметров — всё по левому краю, без дыры посередине */
.doc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  line-height: 1.45;
}

.doc-table td {
  padding: 7px 10px 7px 0;
  vertical-align: top;
  border-top: 1px solid var(--color-border);
  text-align: left;
}

.doc-table tr:first-child td {
  border-top-color: var(--color-border);
}

.doc-table__key {
  width: 140px;
  color: var(--color-text);
  font-weight: 600;
  white-space: nowrap;
}

.doc-table__key--meta {
  color: var(--color-text-muted);
  font-size: 12.5px;
}

.doc-table__key--ast {
  width: 210px;
  white-space: normal;
}

.doc-table__key--keys {
  width: 190px;
}

.doc-table__val {
  color: var(--color-text);
}

.doc-sig {
  margin-top: 3px;
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 400;
}

.doc-pitfall {
  margin-top: 5px;
  padding: 4px 8px;
  border-left: 2px solid var(--color-danger);
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  font-size: 12.5px;
}

.doc-steps {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding-left: 20px;
  font-size: 13.5px;
  line-height: 1.5;
}

.doc-pre {
  margin: 4px 0 0;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  line-height: 1.45;
  overflow-x: auto;
  text-align: left;
}

.doc-kbd {
  display: inline-block;
  margin-right: 4px;
  margin-bottom: 2px;
  padding: 1px 6px;
  border: 1px solid var(--color-border);
  border-bottom-width: 2px;
  border-radius: 4px;
  background: var(--color-surface);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

.doc-ctx {
  margin-left: 6px;
  color: var(--color-text-muted);
  font-size: 12px;
}

code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.5px;
}
</style>
