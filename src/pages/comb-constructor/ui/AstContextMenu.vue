<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { AstNode, SetNode } from "@/entities/combinatorics";
import type { SelectedTarget, VisibleTreeItem } from "../model/astFactories";

export interface ContextMenuState {
  x: number;
  y: number;
  target: SelectedTarget;
}

const props = defineProps<{
  menu: ContextMenuState;
  primaryNode: SetNode | AstNode | null;
  selectedItems: VisibleTreeItem[];
}>();

const emit = defineEmits<{
  close: [];
  addBranch: [];
  copy: [];
  paste: [];
  duplicate: [];
  delete: [];
  wrapNot: [];
  wrapAnd: [];
  wrapOr: [];
  wrapGroup: [type: "And" | "Or"];
  unwrap: [];
}>();

const menuRef = ref<HTMLElement | null>(null);
const position = ref({ left: props.menu.x, top: props.menu.y });

const isSet = computed(() => props.menu.target.kind === "set");
const multiCount = computed(() => props.selectedItems.length);
const multiAstCount = computed(() => props.selectedItems.filter((i) => i.kind === "ast").length);

const canAddBranch = computed(() => {
  const t = props.primaryNode?.type;
  return t === "DecartSet" || t === "UnionSet" || t === "And" || t === "Or";
});

const canDuplicate = computed(() => props.selectedItems.some((i) => i.arrayKey !== null));

const canUnwrap = computed(() => {
  const n = props.primaryNode;
  if (!n) return false;
  return (
    n.type === "Not" ||
    n.type === "Abs" ||
    n.type === "CombinationSet" ||
    n.type === "PermutationSet" ||
    n.type === "SubSet" ||
    ((n.type === "And" || n.type === "Or") && (n.conditions?.length ?? 0) > 0) ||
    (n.type === "DecartSet" && n.dimensions.length === 1) ||
    (n.type === "UnionSet" && n.sets.length === 1)
  );
});

function clampPosition() {
  const el = menuRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const maxLeft = Math.max(8, window.innerWidth - rect.width - 12);
  const maxTop = Math.max(8, window.innerHeight - rect.height - 12);
  position.value = {
    left: Math.min(props.menu.x, maxLeft),
    top: Math.min(props.menu.y, maxTop),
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
    class="ast-ctx-menu"
    role="menu"
    :style="{ left: `${position.left}px`, top: `${position.top}px` }"
    @contextmenu.prevent
  >
    <div class="ast-ctx-menu__header">
      <span>{{ multiCount > 1 ? `Выбрано узлов: ${multiCount}` : primaryNode?.type }}</span>
    </div>

    <button
      v-if="multiCount === 1 && canAddBranch"
      type="button"
      role="menuitem"
      class="ast-ctx-menu__item"
      @click="run(() => emit('addBranch'))"
    >
      <span>Добавить ветку</span>
      <kbd class="ast-ctx-menu__kbd">+</kbd>
    </button>

    <button
      type="button"
      role="menuitem"
      class="ast-ctx-menu__item"
      @click="run(() => emit('copy'))"
    >
      <span>Копировать узел</span>
      <kbd class="ast-ctx-menu__kbd">Ctrl+C</kbd>
    </button>

    <button
      type="button"
      role="menuitem"
      class="ast-ctx-menu__item"
      @click="run(() => emit('paste'))"
    >
      <span>{{ canAddBranch ? "Вставить внутрь" : "Заменить из буфера" }}</span>
      <kbd class="ast-ctx-menu__kbd">Ctrl+V</kbd>
    </button>

    <button
      v-if="canDuplicate"
      type="button"
      role="menuitem"
      class="ast-ctx-menu__item"
      @click="run(() => emit('duplicate'))"
    >
      <span>Дублировать {{ multiCount > 1 ? `(${multiCount})` : "" }}</span>
      <kbd class="ast-ctx-menu__kbd">Ctrl+D</kbd>
    </button>

    <div class="ast-ctx-menu__sep" />

    <template v-if="multiAstCount >= 2">
      <button
        type="button"
        role="menuitem"
        class="ast-ctx-menu__item ast-ctx-menu__item--accent"
        @click="run(() => emit('wrapGroup', 'And'))"
      >
        <span>Объединить в And ({{ multiAstCount }})</span>
      </button>
      <button
        type="button"
        role="menuitem"
        class="ast-ctx-menu__item ast-ctx-menu__item--accent"
        @click="run(() => emit('wrapGroup', 'Or'))"
      >
        <span>Объединить в Or ({{ multiAstCount }})</span>
      </button>
      <div class="ast-ctx-menu__sep" />
    </template>

    <template v-else-if="multiCount === 1 && !isSet">
      <button
        type="button"
        role="menuitem"
        class="ast-ctx-menu__item"
        @click="run(() => emit('wrapNot'))"
      >
        <span>Обернуть в Not (НЕ)</span>
      </button>
      <button
        type="button"
        role="menuitem"
        class="ast-ctx-menu__item"
        @click="run(() => emit('wrapAnd'))"
      >
        <span>Обернуть в And (И)</span>
      </button>
      <button
        type="button"
        role="menuitem"
        class="ast-ctx-menu__item"
        @click="run(() => emit('wrapOr'))"
      >
        <span>Обернуть в Or (ИЛИ)</span>
      </button>
    </template>

    <button
      v-if="multiCount === 1 && canUnwrap"
      type="button"
      role="menuitem"
      class="ast-ctx-menu__item"
      @click="run(() => emit('unwrap'))"
    >
      <span>Снять обёртку (развернуть)</span>
    </button>

    <div class="ast-ctx-menu__sep" />

    <button
      type="button"
      role="menuitem"
      class="ast-ctx-menu__item ast-ctx-menu__item--danger"
      @click="run(() => emit('delete'))"
    >
      <span>{{
        canDuplicate ? `Удалить ${multiCount > 1 ? `(${multiCount})` : ""}` : "Сбросить узел"
      }}</span>
      <kbd class="ast-ctx-menu__kbd">Del</kbd>
    </button>
  </div>
</template>

<style scoped>
.ast-ctx-menu {
  position: fixed;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 230px;
  padding: 6px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-popover);
  user-select: none;
  animation: ctx-pop 140ms var(--ease-out);
}

@keyframes ctx-pop {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
}

.ast-ctx-menu__header {
  padding: 4px 8px 6px;
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
}

.ast-ctx-menu__sep {
  height: 1px;
  margin: 4px 2px;
  background: var(--color-border);
}

.ast-ctx-menu__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  padding: 6px 8px;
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

.ast-ctx-menu__item:hover {
  background: var(--color-surface-hover);
}

.ast-ctx-menu__item--accent {
  color: var(--color-accent);
}

.ast-ctx-menu__item--danger {
  color: var(--color-danger);
}

.ast-ctx-menu__item--danger:hover {
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
}

.ast-ctx-menu__kbd {
  padding: 1px 5px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-page);
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
}
</style>
