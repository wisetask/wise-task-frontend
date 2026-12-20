<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { startCompletion } from "@codemirror/autocomplete";
import { foldAll, unfoldAll } from "@codemirror/language";
import { closeLintPanel, nextDiagnostic, openLintPanel } from "@codemirror/lint";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { UiButton, UiIcon } from "@/shared/ui";
import {
  AST_SNIPPET_TEMPLATES,
  createAstEditorSetup,
  makeFontSizeExtension,
} from "../model/astCodeMirror";
import { lintTaskAstJson } from "../model/astLinter";
import AstJsonContextMenu from "./AstJsonContextMenu.vue";

const props = defineProps<{
  scale: number;
}>();

const emit = defineEmits<{
  changeScale: [nextScale: number];
}>();

const model = defineModel<string>({ required: true });

const hostRef = ref<HTMLElement | null>(null);
const ctxMenu = ref<{ x: number; y: number; hasSelection: boolean } | null>(null);

let view: EditorView | null = null;
let fontCompartment: Compartment | null = null;
let isSyncingFromEditor = false;

const diagnostics = computed(() => lintTaskAstJson(model.value));
const errorCount = computed(() => diagnostics.value.filter((d) => d.severity === "error").length);
const warningCount = computed(
  () => diagnostics.value.filter((d) => d.severity === "warning").length,
);

function formatJson() {
  if (!view) return;
  try {
    const formatted = JSON.stringify(JSON.parse(model.value), null, 2);
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: formatted },
    });
  } catch {
    openLintPanel(view);
  }
}

function triggerAutocomplete() {
  if (!view) return;
  view.focus();
  startCompletion(view);
}

function handleStatusClick() {
  if (!view) return;
  view.focus();
  if (errorCount.value > 0 || warningCount.value > 0) {
    openLintPanel(view);
    nextDiagnostic(view);
  } else {
    closeLintPanel(view);
  }
}

function onContextMenu(event: MouseEvent) {
  if (!view) return;
  event.preventDefault();
  const sel = view.state.selection.main;
  ctxMenu.value = {
    x: event.clientX,
    y: event.clientY,
    hasSelection: !sel.empty,
  };
}

async function copySelection() {
  if (!view) return;
  const sel = view.state.selection.main;
  if (sel.empty) return;
  const text = view.state.sliceDoc(sel.from, sel.to);
  await navigator.clipboard.writeText(text);
}

async function cutSelection() {
  if (!view) return;
  const sel = view.state.selection.main;
  if (sel.empty) return;
  const text = view.state.sliceDoc(sel.from, sel.to);
  await navigator.clipboard.writeText(text);
  view.dispatch({ changes: { from: sel.from, to: sel.to, insert: "" } });
}

async function pasteAtCursor() {
  if (!view) return;
  try {
    const text = await navigator.clipboard.readText();
    const sel = view.state.selection.main;
    view.dispatch({
      changes: { from: sel.from, to: sel.to, insert: text },
      selection: { anchor: sel.from + text.length },
    });
    view.focus();
  } catch {
    // clipboard permission denied
  }
}

function insertSnippetByKey(key: string) {
  if (!view) return;
  const snippet = AST_SNIPPET_TEMPLATES[key];
  if (!snippet) return;
  const sel = view.state.selection.main;
  view.dispatch({
    changes: { from: sel.from, to: sel.to, insert: snippet },
    selection: { anchor: sel.from + snippet.length },
  });
  view.focus();
}

function onEditorWheel(event: WheelEvent) {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  const delta = event.deltaY < 0 ? 10 : -10;
  emit("changeScale", props.scale + delta);
}

watch(
  () => props.scale,
  (nextScale) => {
    if (!view || !fontCompartment) return;
    view.dispatch({
      effects: fontCompartment.reconfigure(makeFontSizeExtension(nextScale)),
    });
  },
);

watch(model, (nextVal) => {
  if (isSyncingFromEditor || !view) return;
  const current = view.state.doc.toString();
  if (current !== nextVal) {
    view.dispatch({
      changes: { from: 0, to: current.length, insert: nextVal },
    });
  }
});

onMounted(() => {
  if (!hostRef.value) return;
  const setup = createAstEditorSetup(props.scale, (nextText) => {
    isSyncingFromEditor = true;
    model.value = nextText;
    isSyncingFromEditor = false;
  });
  fontCompartment = setup.fontCompartment;

  view = new EditorView({
    state: EditorState.create({
      doc: model.value,
      extensions: setup.extensions,
    }),
    parent: hostRef.value,
  });
});

onBeforeUnmount(() => {
  view?.destroy();
  view = null;
});
</script>

<template>
  <div class="ast-json-editor" @wheel="onEditorWheel">
    <div class="ast-json-editor__toolbar">
      <div class="ast-json-editor__status">
        <button
          type="button"
          class="ast-json-editor__stat-btn"
          :class="{
            'ast-json-editor__stat-btn--ok': errorCount === 0 && warningCount === 0,
            'ast-json-editor__stat-btn--err': errorCount > 0,
            'ast-json-editor__stat-btn--warn': errorCount === 0 && warningCount > 0,
          }"
          :title="
            errorCount > 0 || warningCount > 0
              ? 'Перейти к проблеме (Ctrl+Shift+M)'
              : 'AST проверен: ошибок нет'
          "
          @click="handleStatusClick"
        >
          <span class="ast-json-editor__dot" />
          <template v-if="errorCount === 0 && warningCount === 0">
            AST проверен: ошибок нет
          </template>
          <template v-else-if="errorCount > 0">
            {{ diagnostics.find((d) => d.severity === "error")?.message }}
          </template>
          <template v-else> Предупреждений: {{ warningCount }} </template>
        </button>
      </div>

      <div class="ast-json-editor__actions">
        <span class="ast-json-editor__hint">
          <kbd>Ctrl+Space</kbd> сниппеты · <kbd>ПКМ</kbd> меню
        </span>
        <UiButton size="sm" @click="triggerAutocomplete">
          <UiIcon name="terminal" :size="13" />
          <span>Сниппеты</span>
        </UiButton>
        <UiButton size="sm" :disabled="errorCount > 0" @click="formatJson">
          Форматировать
        </UiButton>
      </div>
    </div>

    <div ref="hostRef" class="ast-json-editor__mount" @contextmenu="onContextMenu" />

    <AstJsonContextMenu
      v-if="ctxMenu !== null"
      :x="ctxMenu.x"
      :y="ctxMenu.y"
      :has-selection="ctxMenu.hasSelection"
      :can-format="errorCount === 0"
      @close="ctxMenu = null"
      @format="formatJson"
      @cut="cutSelection"
      @copy="copySelection"
      @paste="pasteAtCursor"
      @insert-snippet="insertSnippetByKey"
      @fold-all="view && foldAll(view)"
      @unfold-all="view && unfoldAll(view)"
      @open-lint="view && openLintPanel(view)"
    />
  </div>
</template>

<style scoped>
.ast-json-editor {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.ast-json-editor__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  flex-shrink: 0;
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface-muted);
  user-select: none;
}

.ast-json-editor__status {
  min-width: 0;
  max-width: 55%;
}

.ast-json-editor__stat-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  padding: 4px 10px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.ast-json-editor__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}

.ast-json-editor__stat-btn--ok {
  border-color: color-mix(in srgb, var(--color-success) 45%, var(--color-border));
  color: var(--color-success);
}

.ast-json-editor__stat-btn--err {
  border-color: color-mix(in srgb, var(--color-danger) 50%, var(--color-border));
  background: color-mix(in srgb, var(--color-danger) 10%, var(--color-surface));
  color: var(--color-danger);
}

.ast-json-editor__stat-btn--warn {
  border-color: color-mix(in srgb, #e09132 50%, var(--color-border));
  color: #e09132;
}

.ast-json-editor__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.ast-json-editor__hint {
  color: var(--color-text-muted);
  font-size: 12px;
}

.ast-json-editor__hint kbd {
  padding: 1px 5px;
  border: 1px solid var(--color-border);
  border-bottom-width: 2px;
  border-radius: 4px;
  background: var(--color-page);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
}

.ast-json-editor__mount {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

:deep(.cm-ast-tooltip) {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 380px;
  padding: 10px 12px;
  font-family: var(--font-family);
  font-size: 12.5px;
  line-height: 1.45;
}

:deep(.cm-ast-tooltip__title) {
  color: var(--color-accent);
  font-weight: 800;
}

:deep(.cm-ast-tooltip__sig) {
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
}

:deep(.cm-ast-tooltip__extra) {
  margin-top: 2px;
  padding-top: 4px;
  border-top: 1px dashed var(--color-border);
  color: var(--color-text-muted);
  font-size: 11.5px;
}
</style>
