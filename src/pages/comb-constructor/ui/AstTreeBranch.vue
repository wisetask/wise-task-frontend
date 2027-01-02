<script setup lang="ts">
import { computed } from "vue";
import type { AstNode, SetNode } from "@/entities/combinatorics";
import { UiIcon } from "@/shared/ui";
import {
  createDefaultAstNode,
  createDefaultSetNode,
  getChildEntries,
  summarizeAstNode,
  summarizeSetNode,
  targetId,
  type SelectedTarget,
} from "../model/astFactories";

defineOptions({ name: "AstTreeBranch" });

const props = withDefaults(
  defineProps<{
    kind: "set" | "ast";
    node: SetNode | AstNode;
    path: Array<string | number>;
    role?: string;
    selectedIds: readonly string[];
    collapsedIds: ReadonlySet<string>;
    depth?: number;
  }>(),
  {
    role: "",
    depth: 0,
  },
);

const emit = defineEmits<{
  nodeClick: [target: SelectedTarget, modifiers: { ctrl: boolean; shift: boolean }];
  nodeContextMenu: [target: SelectedTarget, event: MouseEvent];
  toggleCollapse: [id: string];
  quickAdd: [path: Array<string | number>, nextParent: SetNode | AstNode];
  nodeHover: [payload: { type: string; rect: DOMRect } | null];
}>();

const id = computed(() => targetId(props.kind, props.path));
const isSelected = computed(() => props.selectedIds.includes(id.value));
const isPrimary = computed(() => props.selectedIds[props.selectedIds.length - 1] === id.value);
const isCollapsed = computed(() => props.collapsedIds.has(id.value));

const children = computed(() => getChildEntries(props.kind, props.node, props.path));
const isLeaf = computed(
  () => props.kind === "ast" && (props.node.type === "Const" || props.node.type === "Var"),
);

const summary = computed(() =>
  props.kind === "set"
    ? summarizeSetNode(props.node as SetNode)
    : summarizeAstNode(props.node as AstNode),
);

const commentText = computed(() =>
  typeof props.node.comment === "string" ? props.node.comment.trim() : "",
);

const canQuickAdd = computed(() => {
  const t = props.node.type;
  return t === "DecartSet" || t === "UnionSet" || t === "And" || t === "Or";
});

function onQuickAddClick() {
  if (props.node.type === "DecartSet") {
    emit("quickAdd", props.path, {
      ...props.node,
      dimensions: [...props.node.dimensions, createDefaultSetNode("NumericSet")],
    });
  } else if (props.node.type === "UnionSet") {
    emit("quickAdd", props.path, {
      ...props.node,
      sets: [...props.node.sets, createDefaultSetNode("NumericSet")],
    });
  } else if (props.node.type === "And" || props.node.type === "Or") {
    emit("quickAdd", props.path, {
      ...props.node,
      conditions: [...(props.node.conditions ?? []), createDefaultAstNode("Equals")],
    });
  }
}

function onRowClick(event: MouseEvent) {
  emit(
    "nodeClick",
    { kind: props.kind, path: props.path },
    { ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey },
  );
}

function onRowContextMenu(event: MouseEvent) {
  event.preventDefault();
  emit("nodeContextMenu", { kind: props.kind, path: props.path }, event);
}
</script>

<template>
  <div class="tree-branch">
    <div
      class="tree-row"
      :class="{
        'tree-row--selected': isSelected,
        'tree-row--primary': isPrimary,
        'tree-row--set': kind === 'set',
        'tree-row--leaf': isLeaf,
      }"
      :style="{ paddingLeft: `calc(${depth * 18 + 6}px * var(--tree-scale, 1))` }"
      :title="commentText || undefined"
      @click="onRowClick"
      @contextmenu="onRowContextMenu"
    >
      <button
        v-if="children.length > 0"
        type="button"
        class="tree-row__toggle"
        :class="{ 'tree-row__toggle--collapsed': isCollapsed }"
        :aria-label="isCollapsed ? 'Развернуть' : 'Свернуть'"
        @click.stop="emit('toggleCollapse', id)"
      >
        <UiIcon name="chevronDown" :size="12" />
      </button>
      <span v-else class="tree-row__dot" />

      <span v-if="role" class="tree-row__role">{{ role }}:</span>
      <span
        class="tree-row__type"
        @mouseenter="
          emit('nodeHover', {
            type: node.type,
            rect: ($event.currentTarget as HTMLElement).getBoundingClientRect(),
          })
        "
        @mouseleave="emit('nodeHover', null)"
      >
        {{ node.type }}
      </span>
      <span
        v-if="
          summary &&
          (isCollapsed ||
            children.length === 0 ||
            kind === 'set' ||
            node.type === 'And' ||
            node.type === 'Or' ||
            node.type === 'Every' ||
            node.type === 'Exists' ||
            node.type === 'Count' ||
            node.type === 'ValueFrequencies')
        "
        class="tree-row__summary"
      >
        {{ summary }}
      </span>
      <span v-if="commentText" class="tree-row__comment">// {{ commentText }}</span>

      <button
        v-if="canQuickAdd"
        type="button"
        class="tree-row__add"
        title="Добавить ветку"
        @click.stop="onQuickAddClick"
      >
        +
      </button>
    </div>

    <div
      v-if="!isCollapsed && children.length > 0"
      class="tree-branch__children"
      :style="{ '--guide-x': `${depth * 18 + 14}px` }"
    >
      <AstTreeBranch
        v-for="child in children"
        :key="child.key"
        :kind="kind"
        :node="child.node"
        :path="child.path"
        :role="child.role"
        :selected-ids="selectedIds"
        :collapsed-ids="collapsedIds"
        :depth="depth + 1"
        @node-click="(t, m) => emit('nodeClick', t, m)"
        @node-hover="emit('nodeHover', $event)"
        @node-context-menu="(t, e) => emit('nodeContextMenu', t, e)"
        @toggle-collapse="emit('toggleCollapse', $event)"
        @quick-add="(p, next) => emit('quickAdd', p, next)"
      />
    </div>
  </div>
</template>

<style scoped>
.tree-branch {
  display: flex;
  flex-direction: column;
  user-select: none;
}

.tree-branch__children {
  position: relative;
}

.tree-branch__children::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: calc(10px * var(--tree-scale, 1));
  left: calc(var(--guide-x, 14px) * var(--tree-scale, 1));
  width: 1px;
  background: var(--color-border);
  pointer-events: none;
}

.tree-row {
  display: flex;
  align-items: center;
  gap: calc(6px * var(--tree-scale, 1));
  height: calc(29px * var(--tree-scale, 1));
  padding-right: 8px;
  border-radius: var(--radius-sm);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: calc(12.5px * var(--tree-scale, 1));
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-out);
}

/* Листья (Const, Var) — ниже и спокойнее, чтобы структура дерева читалась легче */
.tree-row--leaf {
  height: calc(23px * var(--tree-scale, 1));
  font-size: calc(12px * var(--tree-scale, 1));
}

.tree-row--leaf .tree-row__type {
  color: var(--color-text-muted);
  font-weight: 500;
}

.tree-row--leaf .tree-row__summary {
  color: var(--color-text);
  font-weight: 600;
  opacity: 1;
}

.tree-row:hover {
  background: var(--color-surface-hover);
}

.tree-row--selected {
  background: color-mix(in srgb, var(--color-accent) 14%, transparent);
}

.tree-row--primary {
  background: var(--color-accent-muted);
  outline: 1px solid color-mix(in srgb, var(--color-accent) 60%, transparent);
}

.tree-row__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
}

.tree-row__toggle:hover {
  background: var(--color-border);
  color: var(--color-text);
}

.tree-row__toggle svg {
  transition: transform var(--duration-fast) var(--ease-out);
}

.tree-row__toggle--collapsed svg {
  transform: rotate(-90deg);
}

.tree-row__dot {
  display: inline-block;
  width: 16px;
  text-align: center;
  color: var(--color-text-muted);
  opacity: 0.4;
}

.tree-row__dot::before {
  content: "•";
}

.tree-row__role {
  color: var(--color-text-muted);
  font-size: calc(11.5px * var(--tree-scale, 1));
  opacity: 0.85;
}

.tree-row__type {
  color: var(--color-accent);
  font-weight: 700;
}

.tree-row--set .tree-row__type {
  color: var(--color-success);
}

.tree-row__summary {
  color: var(--color-text);
  opacity: 0.85;
  white-space: nowrap;
}

.tree-row__comment {
  margin-left: 4px;
  padding: 1px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--color-text-muted) 11%, transparent);
  color: var(--color-text-muted);
  font-family: var(--font-family);
  font-size: calc(11.5px * var(--tree-scale, 1));
  font-style: italic;
  white-space: nowrap;
}

.tree-row__add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-left: 4px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  opacity: 0;
  cursor: pointer;
  transition:
    opacity var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.tree-row:hover .tree-row__add,
.tree-row--primary .tree-row__add {
  opacity: 1;
}

.tree-row__add:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}
</style>
