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
  openTemplates: [];
}>();

const activeSection = ref<HelpSectionId>("quickstart");
const query = ref("");
const copiedKey = ref<string | null>(null);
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
  matchesQuery(
    "Быстрый старт концепция sourceSet item verifier true false пайплайн перебор worker",
  ),
);

const totalSearchHits = computed(
  () =>
    (matchesQuickstart.value ? 1 : 0) +
    filteredSets.value.length +
    filteredAstGroups.value.reduce((acc, g) => acc + g.items.length, 0) +
    filteredRecipes.value.length +
    filteredShortcuts.value.length,
);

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

function onOpenTemplates() {
  emit("close");
  emit("openTemplates");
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
  if (searchInput.value !== null) {
    searchInput.value.focus({ preventScroll: true });
  }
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
          placeholder="Найти множество, узел, рецепт или клавишу..."
          aria-label="Найти множество, узел, рецепт или клавишу"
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
          Найдено совпадений: <b>{{ totalSearchHits }}</b>
        </span>
      </div>

      <div class="comb-help__body">
        <p v-if="isSearching && totalSearchHits === 0" class="comb-help__nothing">
          Ничего не нашлось. Попробуйте другое слово, например «Count», «DecartSet» или «Ctrl».
        </p>

        <div
          v-if="
            (!isSearching && activeSection === 'quickstart') || (isSearching && matchesQuickstart)
          "
          class="comb-help__stack"
        >
          <section class="comb-help__section">
            <h3 class="comb-help__section-title">Как устроена модель задачи</h3>
            <p class="comb-help__text">
              Модель описывается структурой <code>TaskAst</code> и состоит из генератора
              пространства исходов и предиката проверки:
            </p>
            <dl class="comb-help__rows">
              <div class="comb-help__row comb-help__row--stack">
                <dt class="comb-help__name">
                  <code class="comb-help__code comb-help__code--set">1. sourceSet</code> —
                  пространство элементарных исходов Ω
                </dt>
                <dd class="comb-help__desc">
                  Лениво генерирует каждый исход и передаёт его в контекст верификатора под именем
                  переменной <code>item</code>.
                </dd>
              </div>
              <div class="comb-help__row comb-help__row--stack">
                <dt class="comb-help__name">
                  <code class="comb-help__code">2. verifier</code> — AST-предикат проверки
                </dt>
                <dd class="comb-help__desc">
                  Вычисляется для каждого <code>item ∈ Ω</code> и возвращает
                  <code>true</code> (исход удовлетворяет условию) или <code>false</code>.
                </dd>
              </div>
              <div class="comb-help__row comb-help__row--stack">
                <dt class="comb-help__name">
                  <code class="comb-help__code">3. Web Worker</code> — фоновый подсчёт ответа
                </dt>
                <dd class="comb-help__desc">
                  При проверке на шаге «Что увидит студент» движок перебирает до
                  <code>2 500 000</code> исходов и сверяет число подходящих с формулой студента.
                </dd>
              </div>
            </dl>
          </section>

          <section class="comb-help__section">
            <h3 class="comb-help__section-title">Пошаговый пайплайн создания задачи</h3>
            <ol class="comb-help__steps">
              <li>
                На шаге <strong>«Основное»</strong> заполните название, категорию и формулировку
                условия задачи.
              </li>
              <li>
                В дереве <code>sourceSet</code> выберите комбинаторную схему генерации исходов
                (например, <code>CombinationSet</code> или <code>DecartSet</code>).
              </li>
              <li>
                В дереве <code>verifier</code> соберите условие проверки <code>item</code> через
                инспектор справа или вставьте готовый паттерн из вкладки <strong>«Рецепты»</strong>.
              </li>
              <li>
                Перейдите на шаг <strong>«Что увидит студент»</strong> и введите эталонную формулу
                (например, <code>C(9, 2) * C(27, 3)</code>), чтобы убедиться, что ответ сходится.
              </li>
            </ol>
          </section>
        </div>

        <div
          v-if="
            (!isSearching && activeSection === 'sets') || (isSearching && filteredSets.length > 0)
          "
          class="comb-help__stack"
        >
          <section v-for="s in filteredSets" :key="s.type" class="comb-help__section">
            <div class="comb-help__section-head">
              <h3 class="comb-help__section-title">
                <code class="comb-help__code comb-help__code--set">{{ s.type }}</code>
                <span>— {{ s.title }}</span>
              </h3>
              <button
                type="button"
                class="comb-help__copy-btn"
                @click="copySnippet(`set-${s.type}`, s.exampleJson)"
              >
                <UiIcon :name="copiedKey === `set-${s.type}` ? 'check' : 'copy'" :size="13" />
                <span>{{ copiedKey === `set-${s.type}` ? "Скопировано" : "Пример JSON" }}</span>
              </button>
            </div>

            <p class="comb-help__text">{{ s.summary }}</p>

            <dl class="comb-help__rows">
              <div v-for="p in s.params" :key="p.name" class="comb-help__row">
                <dt class="comb-help__name">
                  <code>{{ p.name }}</code>
                </dt>
                <dd class="comb-help__desc">{{ p.desc }}</dd>
              </div>
              <div class="comb-help__row">
                <dt class="comb-help__name">Формат <code>item</code></dt>
                <dd class="comb-help__desc">
                  <code>{{ s.itemFormat }}</code>
                </dd>
              </div>
              <div class="comb-help__row">
                <dt class="comb-help__name">Мощность |Ω|</dt>
                <dd class="comb-help__desc">
                  <code>{{ s.cardinalityFormula }}</code>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <div
          v-if="
            (!isSearching && activeSection === 'ast') ||
            (isSearching && filteredAstGroups.length > 0)
          "
          class="comb-help__stack"
        >
          <section v-for="grp in filteredAstGroups" :key="grp.groupId" class="comb-help__section">
            <h3 class="comb-help__section-title">{{ grp.title }}</h3>
            <dl class="comb-help__rows">
              <div
                v-for="node in grp.items"
                :key="node.type"
                class="comb-help__row comb-help__row--stack"
              >
                <dt class="comb-help__node-head">
                  <code class="comb-help__code">{{ node.type }}</code>
                  <span class="comb-help__sig">{{ node.signature }}</span>
                </dt>
                <dd class="comb-help__desc">{{ node.description }}</dd>
                <dd v-if="node.pitfall" class="comb-help__pitfall">
                  <strong>Важно:</strong> {{ node.pitfall }}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <div
          v-if="
            (!isSearching && activeSection === 'recipes') ||
            (isSearching && filteredRecipes.length > 0)
          "
          class="comb-help__stack"
        >
          <section v-for="recipe in filteredRecipes" :key="recipe.id" class="comb-help__section">
            <div class="comb-help__section-head">
              <h3 class="comb-help__section-title">{{ recipe.title }}</h3>
              <span class="comb-help__badge">{{ recipe.badge }}</span>
            </div>

            <p class="comb-help__text">{{ recipe.description }}</p>
            <p class="comb-help__meta">
              Ожидаемый <code>sourceSet</code>: <span>{{ recipe.expectedSourceSet }}</span>
            </p>

            <pre class="comb-help__pre">{{ JSON.stringify(recipe.ast, null, 2) }}</pre>

            <div class="comb-help__recipe-actions">
              <UiButton
                size="sm"
                @click="copySnippet(`rec-${recipe.id}`, JSON.stringify(recipe.ast, null, 2))"
              >
                <UiIcon :name="copiedKey === `rec-${recipe.id}` ? 'check' : 'copy'" :size="14" />
                <span>{{
                  copiedKey === `rec-${recipe.id}` ? "Скопировано" : "Скопировать JSON"
                }}</span>
              </UiButton>
              <UiButton
                size="sm"
                variant="primary"
                @click="handleInsertAst(recipe.ast, recipe.title)"
              >
                <UiIcon name="check" :size="14" />
                <span>Вставить пример в верификатор</span>
              </UiButton>
            </div>
          </section>
        </div>

        <div
          v-if="
            (!isSearching && activeSection === 'shortcuts') ||
            (isSearching && filteredShortcuts.length > 0)
          "
          class="comb-help__columns"
        >
          <section class="comb-help__section">
            <h3 class="comb-help__section-title">Дерево Outliner и мультивыделение</h3>
            <dl class="comb-help__rows">
              <div
                v-for="(row, idx) in filteredShortcuts.slice(0, 5)"
                :key="idx"
                class="comb-help__row"
              >
                <dt class="comb-help__name">{{ row.action }}</dt>
                <dd class="comb-help__keys">
                  <kbd v-for="k in row.keys" :key="k" class="comb-help__key">{{ k }}</kbd>
                </dd>
              </div>
            </dl>
          </section>

          <section class="comb-help__section">
            <h3 class="comb-help__section-title">Редактирование и сохранение</h3>
            <dl class="comb-help__rows">
              <div
                v-for="(row, idx) in filteredShortcuts.slice(5)"
                :key="idx"
                class="comb-help__row"
              >
                <dt class="comb-help__name">{{ row.action }}</dt>
                <dd class="comb-help__keys">
                  <kbd v-for="k in row.keys" :key="k" class="comb-help__key">{{ k }}</kbd>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <footer class="comb-help__footer">
        <span>Нужна готовая заготовка задачи целиком?</span>
        <button type="button" class="comb-help__footer-btn" @click="onOpenTemplates">
          Открыть шаблоны моделей
        </button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.comb-help {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-5);
  background: rgb(6 18 14 / 45%);
  backdrop-filter: blur(3px);
  animation: comb-help-fade var(--duration) var(--ease-out);
}

.comb-help__dialog {
  display: flex;
  flex-direction: column;
  width: min(860px, 100%);
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
  animation: comb-help-in var(--duration) var(--ease-spring);
}

.comb-help__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.comb-help__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 800;
  white-space: nowrap;
}

.comb-help__search {
  flex: 1;
  min-width: 0;
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.comb-help__search:focus {
  border-color: var(--color-accent);
  outline: none;
  box-shadow: 0 0 0 3px var(--color-accent-muted);
}

.comb-help__close {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--control-height-sm);
  height: var(--control-height-sm);
  padding: 0;
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.comb-help__close svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  transition: transform var(--duration) var(--ease-spring);
}

.comb-help__close:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.comb-help__close:hover svg {
  transform: rotate(90deg);
}

.comb-help__close:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.comb-help__subbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-5);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface-muted);
}

.comb-help__search-count {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.comb-help__body {
  min-height: 0;
  padding: var(--space-4) var(--space-5) var(--space-5);
  overflow-y: auto;
}

.comb-help__nothing {
  margin: var(--space-5) 0;
  color: var(--color-text-muted);
  text-align: center;
}

.comb-help__stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.comb-help__columns {
  columns: 2 320px;
  column-gap: var(--space-4);
}

.comb-help__columns .comb-help__section {
  margin-bottom: var(--space-4);
  break-inside: avoid;
}

.comb-help__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-page);
}

.comb-help__section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.comb-help__section-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: var(--color-accent);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.comb-help__section-title span {
  color: var(--color-text);
}

.comb-help__text,
.comb-help__meta {
  margin: 0;
  font-size: var(--font-size-sm);
  line-height: 1.5;
}

.comb-help__meta {
  color: var(--color-text-muted);
  font-size: 12.5px;
}

.comb-help__meta span {
  color: var(--color-text);
  font-weight: 600;
}

.comb-help__text code,
.comb-help__meta code,
.comb-help__steps code,
.comb-help__name code,
.comb-help__desc code {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
}

.comb-help__code {
  padding: 2px 7px;
  border-radius: var(--radius-sm);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
}

.comb-help__code--set {
  background: color-mix(in srgb, var(--color-success) 16%, transparent);
  color: var(--color-success);
}

.comb-help__badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: 11.5px;
  font-weight: 700;
}

.comb-help__steps {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding-left: var(--space-5);
  font-size: var(--font-size-sm);
  line-height: 1.5;
}

.comb-help__rows {
  margin: 0;
}

.comb-help__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 6px 0;
}

.comb-help__row--stack {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.comb-help__row + .comb-help__row {
  border-top: 1px dashed var(--color-border);
}

.comb-help__node-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.comb-help__sig {
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}

.comb-help__name {
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.comb-help__desc {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  line-height: 1.45;
  text-align: right;
}

.comb-help__row--stack .comb-help__desc {
  text-align: left;
}

.comb-help__pitfall {
  padding: 4px 10px;
  border-left: 2px solid var(--color-danger);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  color: var(--color-text);
  font-size: 12px;
  line-height: 1.45;
}

.comb-help__keys {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-1);
  margin: 0;
}

.comb-help__key {
  min-width: 24px;
  padding: 2px 7px;
  border: 1px solid var(--color-border);
  border-bottom-width: 2px;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
}

.comb-help__copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.comb-help__copy-btn:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.comb-help__pre {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  line-height: 1.45;
  overflow-x: auto;
}

.comb-help__recipe-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-2);
  padding-top: 2px;
}

.comb-help__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-5);
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.comb-help__footer-btn {
  padding: 6px var(--space-3);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.comb-help__footer-btn:hover {
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.comb-help__footer-btn:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@keyframes comb-help-fade {
  from {
    opacity: 0;
  }
}

@keyframes comb-help-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  .comb-help,
  .comb-help__dialog {
    animation: none;
  }
}
</style>
