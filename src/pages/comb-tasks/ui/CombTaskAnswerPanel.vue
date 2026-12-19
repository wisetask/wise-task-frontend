<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { parseCombUserAnswer, type VerifierMode } from "@/entities/combinatorics";
import { UiButton, UiIcon } from "@/shared/ui";
import type { IconName } from "@/shared/ui/icons";

type KeyType = "insert" | "backspace" | "clear" | "arrows";
type KeyStyle = "default" | "accent" | "muted" | "op" | "danger";

interface KeypadKeyConfig {
  id: string;
  label?: string;
  value?: string;
  icon?: IconName;
  type: KeyType;
  style?: KeyStyle;
  title?: string;
  cursorOffset?: number;
}

const props = withDefaults(
  defineProps<{
    loading?: boolean;
    mode?: VerifierMode;
  }>(),
  {
    loading: false,
    mode: "count",
  },
);

const model = defineModel<string>({ default: "" });
const emit = defineEmits<{ submit: [value: string] }>();

const inputRef = ref<HTMLInputElement | null>(null);

const inputPlaceholder = computed(() => {
  switch (props.mode) {
    case "list":
      return "Элементы через ; (например: 13; 14; 23 или empty)";
    case "index":
      return "Порядковый номер (например: 2)";
    default:
      return "Формула или дробь: C(9, 1) * 32 или 1/72";
  }
});

const previewState = computed<{
  ok: boolean;
  formatted?: string;
  error?: string;
}>(() => {
  const raw = model.value.trim();
  if (!raw) return { ok: false };

  if (/C\(\s*,\s*\)|A\(\s*,\s*\)/i.test(raw)) {
    return { ok: false, error: "Укажите аргументы n и k в C(n,k) или A(n,k)" };
  }

  try {
    const items = parseCombUserAnswer(raw);
    if (props.mode !== "list" && items.length > 1) {
      return { ok: false, error: "Для этой задачи ожидается одно значение, а не список через ';'" };
    }
    if (items.length === 0) {
      return { ok: true, formatted: "∅ (пустое множество)" };
    }
    const formatted = items.map((r) => r.toFraction().formatted).join("; ");
    return { ok: true, formatted };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Некорректное выражение",
    };
  }
});

const canSubmit = computed(() => !props.loading && previewState.value.ok);

const keypadGrid: KeypadKeyConfig[] = [
  {
    id: "C",
    label: "C(n,k)",
    value: "C(,)",
    type: "insert",
    style: "accent",
    title: "Сочетания C(n,k)",
    cursorOffset: -2,
  },
  {
    id: "A",
    label: "A(n,k)",
    value: "A(,)",
    type: "insert",
    style: "accent",
    title: "Размещения A(n,k)",
    cursorOffset: -2,
  },
  { id: "open-paren", label: "(", value: "(", type: "insert", style: "muted" },
  { id: "close-paren", label: ")", value: ")", type: "insert", style: "muted" },
  {
    id: "backspace",
    icon: "backspace",
    type: "backspace",
    style: "danger",
    title: "Стереть символ",
  },

  { id: "7", label: "7", value: "7", type: "insert" },
  { id: "8", label: "8", value: "8", type: "insert" },
  { id: "9", label: "9", value: "9", type: "insert" },
  { id: "div", label: "÷", value: "/", type: "insert", style: "op" },
  { id: "clear", icon: "rotateCcw", type: "clear", style: "muted", title: "Очистить поле" },

  { id: "4", label: "4", value: "4", type: "insert" },
  { id: "5", label: "5", value: "5", type: "insert" },
  { id: "6", label: "6", value: "6", type: "insert" },
  { id: "mul", label: "×", value: "*", type: "insert", style: "op" },
  { id: "pow", label: "^", value: "^", type: "insert", style: "op" },

  { id: "1", label: "1", value: "1", type: "insert" },
  { id: "2", label: "2", value: "2", type: "insert" },
  { id: "3", label: "3", value: "3", type: "insert" },
  { id: "sub", label: "−", value: "-", type: "insert", style: "op" },
  { id: "fact", label: "n!", value: "!", type: "insert", style: "op", title: "Факториал" },

  { id: "0", label: "0", value: "0", type: "insert" },
  { id: "comma", label: ",", value: ",", type: "insert" },
  {
    id: "semicolon",
    label: ";",
    value: "; ",
    type: "insert",
    style: props.mode === "list" ? "accent" : undefined,
    title: "Разделитель вариантов (для задач на перечисление)",
  },
  { id: "add", label: "+", value: "+", type: "insert", style: "op" },
  { id: "arrows", type: "arrows" },
];

function handleKeyClick(key: KeypadKeyConfig) {
  if (props.loading) return;
  if (key.type === "insert" && key.value) {
    insertSymbol(key.value, key.cursorOffset ?? 0);
  } else if (key.type === "backspace") {
    handleBackspace();
  } else if (key.type === "clear") {
    model.value = "";
    inputRef.value?.focus();
  }
}

function insertSymbol(symbol: string, cursorOffset = 0) {
  const input = inputRef.value;
  if (!input) return;

  const start = input.selectionStart ?? model.value.length;
  const end = input.selectionEnd ?? model.value.length;
  const current = model.value;

  model.value = current.slice(0, start) + symbol + current.slice(end);

  nextTick(() => {
    input.focus();
    const pos = Math.max(0, start + symbol.length + cursorOffset);
    input.setSelectionRange(pos, pos);
  });
}

function handleBackspace() {
  const input = inputRef.value;
  if (!input) return;

  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? 0;
  if (start === 0 && end === 0) return;

  const current = model.value;
  let newPos = start;

  if (start !== end) {
    model.value = current.slice(0, start) + current.slice(end);
  } else {
    model.value = current.slice(0, start - 1) + current.slice(start);
    newPos = Math.max(0, start - 1);
  }

  nextTick(() => {
    input.focus();
    input.setSelectionRange(newPos, newPos);
  });
}

function moveCursor(dir: "left" | "right") {
  const input = inputRef.value;
  if (!input) return;

  const start = input.selectionStart ?? 0;
  const pos = dir === "left" ? Math.max(0, start - 1) : Math.min(model.value.length, start + 1);
  input.focus();
  input.setSelectionRange(pos, pos);
}

function onSubmit() {
  if (canSubmit.value) {
    emit("submit", model.value.trim());
  }
}
</script>

<template>
  <div class="answer-panel">
    <div class="answer-panel__head">
      <h2 class="answer-panel__title">Решение</h2>
      <span v-if="previewState.ok" class="answer-panel__preview" :title="previewState.formatted">
        = {{ previewState.formatted }}
      </span>
    </div>

    <div class="answer-panel__input-row">
      <input
        ref="inputRef"
        v-model="model"
        type="text"
        class="answer-panel__input"
        :class="{ 'answer-panel__input--invalid': model.trim() !== '' && !previewState.ok }"
        :placeholder="inputPlaceholder"
        :disabled="loading"
        autocomplete="off"
        spellcheck="false"
        @keydown.enter="onSubmit"
      />
      <UiButton
        variant="primary"
        class="answer-panel__submit"
        :disabled="!canSubmit"
        @click="onSubmit"
      >
        <span v-if="loading" class="answer-panel__spinner" aria-hidden="true" />
        <template v-else>
          <UiIcon name="check" :size="18" />
          <span class="answer-panel__submit-text">Проверить</span>
        </template>
      </UiButton>
    </div>

    <p v-if="model.trim() !== '' && previewState.error" class="answer-panel__error">
      {{ previewState.error }}
    </p>

    <div class="answer-panel__keypad">
      <template v-for="key in keypadGrid" :key="key.id">
        <div v-if="key.type === 'arrows'" class="answer-panel__arrows">
          <button
            type="button"
            class="key-btn key-btn--arrow key-btn--muted"
            title="Курсор влево"
            :disabled="loading"
            @click="moveCursor('left')"
          >
            <UiIcon name="arrowLeft" :size="14" />
          </button>
          <button
            type="button"
            class="key-btn key-btn--arrow key-btn--muted"
            title="Курсор вправо"
            :disabled="loading"
            @click="moveCursor('right')"
          >
            <UiIcon name="arrowRight" :size="14" />
          </button>
        </div>

        <button
          v-else
          type="button"
          class="key-btn"
          :class="key.style ? `key-btn--${key.style}` : ''"
          :title="key.title"
          :disabled="loading"
          @click="handleKeyClick(key)"
        >
          <UiIcon v-if="key.icon" :name="key.icon" :size="17" />
          <span v-else-if="key.id === 'C' || key.id === 'A'" class="key-btn__comb">
            {{ key.id }}<span class="key-btn__indices"><sup>k</sup><sub>n</sub></span>
          </span>
          <span v-else>{{ key.label }}</span>
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.answer-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 465px;
  max-width: 100%;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  user-select: none;
}

.answer-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: 24px;
}

.answer-panel__title {
  flex-shrink: 0;
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 800;
}

.answer-panel__preview {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--font-size-sm);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.key-btn__comb {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.key-btn__indices {
  display: inline-flex;
  flex-direction: column;
  margin-left: 1px;
  font-size: 0.58em;
  line-height: 1.05;
}

.key-btn__indices sup,
.key-btn__indices sub {
  position: static;
  font-size: inherit;
  line-height: inherit;
}

.answer-panel__input-row {
  display: flex;
  gap: var(--space-2);
}

.answer-panel__input {
  flex: 1;
  min-width: 0;
  height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--font-size-md);
  font-weight: 600;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.answer-panel__input:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px var(--color-accent-muted);
}

.answer-panel__input--invalid {
  border-color: var(--color-danger);
}

.answer-panel__submit {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 var(--space-4);
}

.answer-panel__spinner {
  width: 18px;
  height: 18px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: comb-spin 650ms linear infinite;
}

@keyframes comb-spin {
  to {
    transform: rotate(360deg);
  }
}

.answer-panel__error {
  margin: 0;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.answer-panel__keypad {
  display: grid;
  grid-template-columns: repeat(5, 48px);
  gap: 8px;
  align-self: flex-start;
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-page);
}

.answer-panel__arrows {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  width: 48px;
  height: 48px;
}

.key-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-card);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: var(--font-size-md);
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    transform var(--duration) var(--ease-spring);
}

.key-btn--arrow {
  width: 100%;
  height: 100%;
}

.key-btn:hover:not(:disabled) {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
  transform: translateY(-1px);
}

.key-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.key-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.key-btn--accent {
  border-color: color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: var(--font-size-lg);
}

.key-btn--op {
  color: var(--color-accent);
}

.key-btn--muted {
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
}

.key-btn--danger {
  color: var(--color-danger);
}

.protocol-term__scroll {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-2);
  overflow-y: auto;
}

@media (max-width: 960px) {
  .protocol-term__scroll {
    position: static;
    max-height: 240px;
  }
}

@media (max-width: 480px) {
  .answer-panel {
    width: 100%;
  }

  .answer-panel__submit-text {
    display: none;
  }

  .answer-panel__submit {
    width: 44px;
    padding: 0;
  }

  .answer-panel__keypad {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    align-self: stretch;
    width: 100%;
    gap: 6px;
  }

  .key-btn {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
  }

  .answer-panel__arrows {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
  }

  .key-btn--arrow {
    aspect-ratio: auto;
  }
}
</style>
