<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps<{
  x: number;
  y: number;
  hasSelection: boolean;
  canFormat: boolean;
}>();

const emit = defineEmits<{
  close: [];
  format: [];
  cut: [];
  copy: [];
  paste: [];
  insertSnippet: [key: string];
  foldAll: [];
  unfoldAll: [];
  openLint: [];
}>();

const menuRef = ref<HTMLElement | null>(null);
const position = ref({ left: props.x, top: props.y });

const snippetItems = [
  { key: "count", label: "Count (подсчёт элементов)" },
  { key: "card2d", label: "Карты 2D (номинал / масть)" },
  { key: "freq", label: "ValueFrequencies (частоты)" },
  { key: "like", label: "Like (сравнение мультимножеств)" },
  { key: "todigit", label: "ToDigit (склейка цифр в число)" },
  { key: "every", label: "Every (квантор ∀)" },
  { key: "and", label: "And (логическое И)" },
  { key: "unique", label: "AllUnique (все различны)" },
  { key: "combSet", label: "CombinationSet C(n, k)" },
  { key: "permRep", label: "PermutationWithRepetitionSet" },
  { key: "distinct", label: "DistinctSet (подстановки)" },
  { key: "decartSet", label: "DecartSet (произведение)" },
];

function clampPosition() {
  const el = menuRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  position.value = {
    left: Math.min(props.x, Math.max(8, window.innerWidth - rect.width - 12)),
    top: Math.min(props.y, Math.max(8, window.innerHeight - rect.height - 12)),
  };
}

function onGlobalPointerDown(event: PointerEvent) {
  if (menuRef.value && event.target instanceof Node && !menuRef.value.contains(event.target)) {
    emit("close");
  }
}

function onGlobalKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.stopPropagation();
    emit("close");
  }
}

function run(fn: () => void) {
  fn();
  emit("close");
}

onMounted(() => {
  clampPosition();
  window.addEventListener("pointerdown", onGlobalPointerDown, true);
  window.addEventListener("keydown", onGlobalKeyDown, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onGlobalPointerDown, true);
  window.removeEventListener("keydown", onGlobalKeyDown, true);
});
</script>

<template>
  <div
    ref="menuRef"
    class="json-ctx-menu"
    role="menu"
    :style="{ left: `${position.left}px`, top: `${position.top}px` }"
    @contextmenu.prevent
  >
    <button
      type="button"
      role="menuitem"
      class="json-ctx-menu__item"
      :disabled="!canFormat"
      @click="run(() => emit('format'))"
    >
      <span>Форматировать JSON</span>
      <kbd class="json-ctx-menu__kbd">Shift+Alt+F</kbd>
    </button>

    <div class="json-ctx-menu__sep" />

    <button
      type="button"
      role="menuitem"
      class="json-ctx-menu__item"
      :disabled="!hasSelection"
      @click="run(() => emit('cut'))"
    >
      <span>Вырезать</span>
      <kbd class="json-ctx-menu__kbd">Ctrl+X</kbd>
    </button>

    <button
      type="button"
      role="menuitem"
      class="json-ctx-menu__item"
      :disabled="!hasSelection"
      @click="run(() => emit('copy'))"
    >
      <span>Копировать</span>
      <kbd class="json-ctx-menu__kbd">Ctrl+C</kbd>
    </button>

    <button
      type="button"
      role="menuitem"
      class="json-ctx-menu__item"
      @click="run(() => emit('paste'))"
    >
      <span>Вставить</span>
      <kbd class="json-ctx-menu__kbd">Ctrl+V</kbd>
    </button>

    <div class="json-ctx-menu__sep" />
    <div class="json-ctx-menu__label">Вставить сниппет в курсор</div>

    <button
      v-for="s in snippetItems"
      :key="s.key"
      type="button"
      role="menuitem"
      class="json-ctx-menu__item json-ctx-menu__item--accent"
      @click="run(() => emit('insertSnippet', s.key))"
    >
      <span>{{ s.label }}</span>
    </button>

    <div class="json-ctx-menu__sep" />

    <button
      type="button"
      role="menuitem"
      class="json-ctx-menu__item"
      @click="run(() => emit('foldAll'))"
    >
      <span>Свернуть все блоки</span>
    </button>

    <button
      type="button"
      role="menuitem"
      class="json-ctx-menu__item"
      @click="run(() => emit('unfoldAll'))"
    >
      <span>Развернуть все блоки</span>
    </button>

    <button
      type="button"
      role="menuitem"
      class="json-ctx-menu__item"
      @click="run(() => emit('openLint'))"
    >
      <span>Панель диагностики AST</span>
      <kbd class="json-ctx-menu__kbd">Ctrl+Shift+M</kbd>
    </button>
  </div>
</template>

<style scoped>
.json-ctx-menu {
  position: fixed;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 245px;
  padding: 6px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-popover);
  user-select: none;
  animation: json-ctx-pop 140ms var(--ease-out);
}

@keyframes json-ctx-pop {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
}

.json-ctx-menu__label {
  padding: 2px 8px 4px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 700;
}

.json-ctx-menu__sep {
  height: 1px;
  margin: 4px 2px;
  background: var(--color-border);
}

.json-ctx-menu__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  padding: 5px 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.json-ctx-menu__item:hover:not(:disabled) {
  background: var(--color-surface-hover);
}

.json-ctx-menu__item:disabled {
  opacity: 0.45;
  cursor: default;
}

.json-ctx-menu__item--accent {
  color: var(--color-accent);
}

.json-ctx-menu__kbd {
  padding: 1px 5px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-page);
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
}
</style>
