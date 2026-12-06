<script setup lang="ts">
import { computed, ref } from "vue";
import type { AstNode, SetNode } from "@/entities/combinatorics";
import { UiIcon } from "@/shared/ui";
import {
  createDefaultAstNode,
  createDefaultSetNode,
  summarizeAstNode,
  summarizeSetNode,
  type SelectedTarget,
} from "../model/astFactories";

defineOptions({ name: "AstTreeBranch" });

interface ChildBranch {
  key: string;
  role: string;
  path: Array<string | number>;
  node: SetNode | AstNode;
}

const props = withDefaults(
  defineProps<{
    kind: "set" | "ast";
    node: SetNode | AstNode;
    path: Array<string | number>;
    role?: string;
    selected: SelectedTarget;
    depth?: number;
  }>(),
  {
    role: "",
    depth: 0,
  },
);

const emit = defineEmits<{
  select: [target: SelectedTarget];
  quickAdd: [path: Array<string | number>, nextParent: SetNode | AstNode];
}>();

const collapsed = ref(false);

const isSelected = computed(
  () =>
    props.selected.kind === props.kind &&
    props.selected.path.length === props.path.length &&
    props.selected.path.every((v, idx) => v === props.path[idx]),
);

const summary = computed(() =>
  props.kind === "set"
    ? summarizeSetNode(props.node as SetNode)
    : summarizeAstNode(props.node as AstNode),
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

const children = computed<ChildBranch[]>(() => {
  if (props.kind === "set") {
    const s = props.node as SetNode;
    if (s.type === "CombinationSet" || s.type === "PermutationSet" || s.type === "SubSet") {
      return [
        { key: "element", role: "element", path: [...props.path, "element"], node: s.element },
      ];
    }
    if (s.type === "DecartSet") {
      return s.dimensions.map((dim, idx) => ({
        key: `dim-${idx}`,
        role: `ось ${idx + 1}`,
        path: [...props.path, "dimensions", idx],
        node: dim,
      }));
    }
    if (s.type === "UnionSet") {
      return s.sets.map((sub, idx) => ({
        key: `set-${idx}`,
        role: `множ. ${idx + 1}`,
        path: [...props.path, "sets", idx],
        node: sub,
      }));
    }
    return [];
  }

  const a = props.node as AstNode;
  switch (a.type) {
    case "GetItem": {
      const list: ChildBranch[] = [];
      if (typeof a.target === "object" && a.target !== null) {
        list.push({
          key: "target",
          role: "target",
          path: [...props.path, "target"],
          node: a.target,
        });
      }
      if (typeof a.index === "object" && a.index !== null) {
        list.push({ key: "index", role: "index", path: [...props.path, "index"], node: a.index });
      }
      return list;
    }
    case "ValueFrequencies":
    case "AllUnique":
    case "Sum":
    case "Min":
    case "Max":
      return typeof a.target === "object" && a.target !== null
        ? [{ key: "target", role: "target", path: [...props.path, "target"], node: a.target }]
        : [];
    case "Abs":
      return [{ key: "value", role: "value", path: [...props.path, "value"], node: a.value }];
    case "Not":
      return [
        { key: "condition", role: "not", path: [...props.path, "condition"], node: a.condition },
      ];
    case "And":
    case "Or":
      return (a.conditions ?? []).map((cond, idx) => ({
        key: `cond-${idx}`,
        role: `#${idx + 1}`,
        path: [...props.path, "conditions", idx],
        node: cond,
      }));
    case "Implies": {
      const list: ChildBranch[] = [];
      if (a.left)
        list.push({ key: "left", role: "если", path: [...props.path, "left"], node: a.left });
      if (a.right)
        list.push({ key: "right", role: "то", path: [...props.path, "right"], node: a.right });
      return list;
    }
    case "Every":
    case "Exists":
    case "Count":
      return [{ key: "body", role: "body", path: [...props.path, "body"], node: a.body }];
    case "Equals":
    case "NotEquals":
    case "Greater":
    case "Less":
    case "GreaterOrEqual":
    case "LessOrEqual":
    case "Add":
    case "Sub":
    case "Mul":
    case "Div":
    case "Mod":
      return [
        { key: "left", role: "left", path: [...props.path, "left"], node: a.left },
        { key: "right", role: "right", path: [...props.path, "right"], node: a.right },
      ];
    default:
      return [];
  }
});
</script>

<template>
  <div class="tree-branch">
    <div
      class="tree-row"
      :class="{
        'tree-row--selected': isSelected,
        'tree-row--set': kind === 'set',
      }"
      :style="{ paddingLeft: `${depth * 18 + 6}px` }"
      @click="emit('select', { kind, path })"
    >
      <button
        v-if="children.length > 0"
        type="button"
        class="tree-row__toggle"
        :class="{ 'tree-row__toggle--collapsed': collapsed }"
        :aria-label="collapsed ? 'Развернуть' : 'Свернуть'"
        @click.stop="collapsed = !collapsed"
      >
        <UiIcon name="chevronDown" :size="12" />
      </button>
      <span v-else class="tree-row__dot" />

      <span v-if="role" class="tree-row__role">{{ role }}:</span>
      <span class="tree-row__type">{{ node.type }}</span>
      <span v-if="summary" class="tree-row__summary">{{ summary }}</span>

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
      v-if="!collapsed && children.length > 0"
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
        :selected="selected"
        :depth="depth + 1"
        @select="emit('select', $event)"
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
  bottom: 10px;
  left: var(--guide-x, 14px);
  width: 1px;
  background: var(--color-border);
  pointer-events: none;
}

.tree-row {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding-right: 8px;
  border-radius: var(--radius-sm);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-out);
}

.tree-row:hover {
  background: var(--color-surface-hover);
}

.tree-row--selected {
  background: var(--color-accent-muted);
  outline: 1px solid color-mix(in srgb, var(--color-accent) 55%, transparent);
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
  opacity: 0.45;
}

.tree-row__dot::before {
  content: "•";
}

.tree-row__role {
  color: var(--color-text-muted);
  font-size: 11.5px;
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
.tree-row--selected .tree-row__add {
  opacity: 1;
}

.tree-row__add:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}
</style>
