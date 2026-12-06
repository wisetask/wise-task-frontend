<script setup lang="ts">
import { computed } from "vue";
import type { AstNode, SetNode } from "@/entities/combinatorics";
import { UiButton, UiIcon } from "@/shared/ui";
import {
  AST_TYPE_GROUPS,
  cloneNode,
  createDefaultAstNode,
  createDefaultSetNode,
  SET_TYPE_OPTIONS,
  type AstNodeType,
  type SelectedTarget,
  type SetNodeType,
  type VisibleTreeItem,
} from "../model/astFactories";

const props = defineProps<{
  target: SelectedTarget;
  node: SetNode | AstNode | null;
  selectedItems: VisibleTreeItem[];
}>();

const emit = defineEmits<{
  update: [next: SetNode | AstNode];
  selectPath: [path: Array<string | number>];
  wrapGroup: [type: "And" | "Or"];
  duplicateGroup: [];
  deleteGroup: [];
  clearSelection: [];
}>();

const isMulti = computed(() => props.selectedItems.length > 1);
const multiAstCount = computed(() => props.selectedItems.filter((i) => i.kind === "ast").length);
const canDuplicateGroup = computed(() => props.selectedItems.some((i) => i.arrayKey !== null));

const isSet = computed(() => props.target.kind === "set");

const parentPath = computed<Array<string | number> | null>(() => {
  if (props.target.path.length === 0) return null;
  const last = props.target.path[props.target.path.length - 1];
  if (typeof last === "number" && props.target.path.length >= 2) {
    return props.target.path.slice(0, -2);
  }
  return props.target.path.slice(0, -1);
});

function onChangeType(event: Event) {
  const val = (event.target as HTMLSelectElement).value;
  if (isSet.value) {
    emit("update", createDefaultSetNode(val as SetNodeType));
  } else {
    emit("update", createDefaultAstNode(val as AstNodeType));
  }
}

function patch(fields: Record<string, unknown>) {
  if (!props.node) return;
  emit("update", { ...props.node, ...fields } as SetNode | AstNode);
}

function wrapWithNot() {
  if (!props.node || isSet.value) return;
  emit("update", {
    type: "Not",
    condition: cloneNode(props.node as AstNode),
  });
}

function wrapWithAnd() {
  if (!props.node || isSet.value) return;
  emit("update", {
    type: "And",
    conditions: [cloneNode(props.node as AstNode), createDefaultAstNode("Equals")],
  });
}

const enumText = computed({
  get() {
    if (!props.node || props.node.type !== "EnumerationList") return "";
    return props.node.values
      .map((v) => (Array.isArray(v) ? JSON.stringify(v) : String(v)))
      .join(", ");
  },
  set(raw: string) {
    const values = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
        try {
          return JSON.parse(s);
        } catch {
          return s;
        }
      });
    patch({ values });
  },
});

const constText = computed({
  get() {
    if (!props.node || props.node.type !== "Const") return "";
    const v = props.node.value;
    return typeof v === "object" ? JSON.stringify(v) : String(v);
  },
  set(raw: string) {
    const trimmed = raw.trim();
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) patch({ value: Number(trimmed) });
    else if (trimmed === "true") patch({ value: true });
    else if (trimmed === "false") patch({ value: false });
    else {
      try {
        patch({ value: JSON.parse(trimmed) });
      } catch {
        patch({ value: raw });
      }
    }
  },
});

const pathText = computed({
  get() {
    if (!props.node || props.node.type !== "GetPath") return "";
    return props.node.path.join(", ");
  },
  set(raw: string) {
    const steps = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (/^-?\d+$/.test(s) ? Number(s) : s));
    patch({ path: steps });
  },
});

function addBranch() {
  if (!props.node) return;
  if (props.node.type === "DecartSet") {
    patch({ dimensions: [...props.node.dimensions, createDefaultSetNode("NumericSet")] });
  } else if (props.node.type === "UnionSet") {
    patch({ sets: [...props.node.sets, createDefaultSetNode("NumericSet")] });
  } else if (props.node.type === "And" || props.node.type === "Or") {
    const list = props.node.conditions ?? [];
    patch({ conditions: [...list, createDefaultAstNode("Equals")] });
  }
}

function removeBranch(idx: number) {
  if (!props.node) return;
  if (props.node.type === "DecartSet" && props.node.dimensions.length > 1) {
    patch({ dimensions: props.node.dimensions.filter((_, i) => i !== idx) });
  } else if (props.node.type === "UnionSet" && props.node.sets.length > 1) {
    patch({ sets: props.node.sets.filter((_, i) => i !== idx) });
  } else if (
    (props.node.type === "And" || props.node.type === "Or") &&
    (props.node.conditions?.length ?? 0) > 1
  ) {
    patch({ conditions: (props.node.conditions ?? []).filter((_, i) => i !== idx) });
  }
}
</script>

<template>
  <aside class="inspector" aria-label="Свойства выбранного узла">
    <div class="inspector__head">
      <span class="inspector__tag" :class="isSet ? 'inspector__tag--set' : 'inspector__tag--ast'">
        {{ isSet ? "Исходы" : "Верификатор" }}
      </span>
      <span
        class="inspector__path"
        :title="target.path.length === 0 ? 'Корень' : target.path.join(' → ')"
      >
        {{ target.path.length === 0 ? "Корень" : target.path.join(" › ") }}
      </span>
    </div>

    <div v-if="parentPath !== null" class="inspector__nav">
      <button type="button" class="inspector__up-btn" @click="emit('selectPath', parentPath)">
        <UiIcon name="arrowLeft" :size="13" />
        <span>К родительскому узлу</span>
      </button>
    </div>

    <div v-if="isMulti" class="inspector__multi">
      <div class="inspector__multi-badge">
        Выбрано узлов: <b>{{ selectedItems.length }}</b>
      </div>

      <ul class="inspector__multi-list">
        <li v-for="item in selectedItems" :key="item.id" class="inspector__multi-item">
          <span class="inspector__multi-kind">{{ item.kind === "set" ? "SET" : "AST" }}</span>
          <span class="inspector__multi-type">{{ item.node.type }}</span>
        </li>
      </ul>

      <div v-if="multiAstCount >= 2" class="inspector__multi-group">
        <span class="inspector__wraps-title">Группировка AST-условий</span>
        <div class="inspector__wraps-row">
          <UiButton size="sm" variant="primary" @click="emit('wrapGroup', 'And')">
            Объединить в And ({{ multiAstCount }})
          </UiButton>
          <UiButton size="sm" @click="emit('wrapGroup', 'Or')">
            Объединить в Or ({{ multiAstCount }})
          </UiButton>
        </div>
      </div>

      <div class="inspector__multi-group">
        <span class="inspector__wraps-title">Действия с выделением</span>
        <div class="inspector__wraps-row">
          <UiButton v-if="canDuplicateGroup" size="sm" @click="emit('duplicateGroup')">
            Дублировать (Ctrl+D)
          </UiButton>
          <UiButton
            v-if="canDuplicateGroup"
            size="sm"
            variant="danger"
            @click="emit('deleteGroup')"
          >
            Удалить (Del)
          </UiButton>
          <UiButton size="sm" variant="ghost" @click="emit('clearSelection')">
            Снять выделение (Esc)
          </UiButton>
        </div>
      </div>
    </div>

    <template v-if="node">
      <label class="inspector__field">
        <span>Тип узла</span>
        <select class="inspector__select" :value="node.type" @change="onChangeType">
          <template v-if="isSet">
            <option v-for="opt in SET_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </template>
          <template v-else>
            <optgroup v-for="grp in AST_TYPE_GROUPS" :key="grp.group" :label="grp.group">
              <option v-for="opt in grp.items" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </optgroup>
          </template>
        </select>
      </label>

      <!-- SET PARAMS -->
      <div v-if="node.type === 'NumericSet'" class="inspector__row">
        <label class="inspector__field">
          <span>Начало (start)</span>
          <input
            type="number"
            class="inspector__input"
            :value="node.start"
            @input="patch({ start: Number(($event.target as HTMLInputElement).value) || 0 })"
          />
        </label>
        <label class="inspector__field">
          <span>Конец (end)</span>
          <input
            type="number"
            class="inspector__input"
            :value="node.end"
            @input="patch({ end: Number(($event.target as HTMLInputElement).value) || 0 })"
          />
        </label>
      </div>

      <label v-else-if="node.type === 'CombinationSet'" class="inspector__field">
        <span>Длина выборки k (length)</span>
        <input
          type="number"
          min="0"
          class="inspector__input"
          :value="node.length"
          @input="
            patch({ length: Math.max(0, Number(($event.target as HTMLInputElement).value) || 0) })
          "
        />
      </label>

      <label v-else-if="node.type === 'PermutationSet'" class="inspector__field">
        <span>Длина k (пусто = полная перестановка)</span>
        <input
          type="number"
          min="1"
          placeholder="Все элементы"
          class="inspector__input"
          :value="node.length ?? ''"
          @input="
            const r = ($event.target as HTMLInputElement).value;
            patch({ length: r === '' ? undefined : Math.max(1, Number(r) || 1) });
          "
        />
      </label>

      <div v-else-if="node.type === 'SubSet'" class="inspector__row">
        <label class="inspector__field">
          <span>Мин. длина (min_length)</span>
          <input
            type="number"
            min="0"
            class="inspector__input"
            :value="node.min_length ?? 0"
            @input="
              patch({
                min_length: Math.max(0, Number(($event.target as HTMLInputElement).value) || 0),
              })
            "
          />
        </label>
        <label class="inspector__field">
          <span>Макс. длина (max_length)</span>
          <input
            type="number"
            min="0"
            placeholder="Авто"
            class="inspector__input"
            :value="node.max_length ?? ''"
            @input="
              const r = ($event.target as HTMLInputElement).value;
              patch({ max_length: r === '' ? undefined : Math.max(0, Number(r) || 0) });
            "
          />
        </label>
      </div>

      <label v-else-if="node.type === 'EnumerationList'" class="inspector__field">
        <span>Элементы через запятую</span>
        <input v-model="enumText" type="text" class="inspector__input inspector__input--mono" />
      </label>

      <div
        v-else-if="node.type === 'DecartSet' || node.type === 'UnionSet'"
        class="inspector__branches"
      >
        <div class="inspector__branches-head">
          <span>
            {{ node.type === "DecartSet" ? "Оси произведения" : "Входящие множества" }}
            ({{ node.type === "DecartSet" ? node.dimensions.length : node.sets.length }})
          </span>
          <UiButton size="sm" @click="addBranch">+ Добавить</UiButton>
        </div>

        <div
          v-for="(item, idx) in node.type === 'DecartSet' ? node.dimensions : node.sets"
          :key="idx"
          class="inspector__branch-item"
        >
          <button
            type="button"
            class="inspector__branch-link"
            @click="
              emit('selectPath', [
                ...target.path,
                node.type === 'DecartSet' ? 'dimensions' : 'sets',
                idx,
              ])
            "
          >
            #{{ idx + 1 }}: {{ item.type }}
          </button>
          <button
            v-if="(node.type === 'DecartSet' ? node.dimensions.length : node.sets.length) > 1"
            type="button"
            class="inspector__branch-del"
            title="Удалить"
            @click="removeBranch(idx)"
          >
            <UiIcon name="close" :size="13" />
          </button>
        </div>
      </div>

      <!-- AST PARAMS -->
      <label v-else-if="node.type === 'Const'" class="inspector__field">
        <span>Значение константы</span>
        <input v-model="constText" type="text" class="inspector__input inspector__input--mono" />
      </label>

      <label v-else-if="node.type === 'Var'" class="inspector__field">
        <span>Имя переменной (item — текущий исход)</span>
        <input
          type="text"
          class="inspector__input inspector__input--mono"
          :value="node.name"
          @input="patch({ name: ($event.target as HTMLInputElement).value })"
        />
      </label>

      <template v-else-if="node.type === 'GetPath'">
        <label class="inspector__field">
          <span>Переменная</span>
          <input
            type="text"
            class="inspector__input inspector__input--mono"
            :value="node.target"
            @input="patch({ target: ($event.target as HTMLInputElement).value })"
          />
        </label>
        <label class="inspector__field">
          <span>Путь (через запятую)</span>
          <input v-model="pathText" type="text" class="inspector__input inspector__input--mono" />
        </label>
      </template>

      <label v-else-if="node.type === 'ValueFrequencies'" class="inspector__field">
        <span>Проекция по оси (axis с 0, опционально)</span>
        <input
          type="number"
          min="0"
          placeholder="Вся запись"
          class="inspector__input"
          :value="node.axis ?? ''"
          @input="
            const r = ($event.target as HTMLInputElement).value;
            patch({ axis: r === '' ? undefined : Math.max(0, Number(r) || 0) });
          "
        />
      </label>

      <template
        v-else-if="node.type === 'Every' || node.type === 'Exists' || node.type === 'Count'"
      >
        <label class="inspector__field">
          <span>Переменная цикла (var)</span>
          <input
            type="text"
            class="inspector__input inspector__input--mono"
            :value="node.var"
            @input="patch({ var: ($event.target as HTMLInputElement).value || 'i' })"
          />
        </label>
        <div class="inspector__row">
          <label class="inspector__field">
            <span>От (start)</span>
            <input
              type="number"
              class="inspector__input"
              :value="typeof node.range.start === 'number' ? node.range.start : 0"
              @input="
                patch({
                  range: {
                    ...node.range,
                    start: Number(($event.target as HTMLInputElement).value) || 0,
                  },
                })
              "
            />
          </label>
          <label class="inspector__field">
            <span>До включ. (end)</span>
            <input
              type="number"
              class="inspector__input"
              :value="typeof node.range.end === 'number' ? node.range.end : 0"
              @input="
                patch({
                  range: {
                    ...node.range,
                    end: Number(($event.target as HTMLInputElement).value) || 0,
                  },
                })
              "
            />
          </label>
        </div>
      </template>

      <div v-else-if="node.type === 'And' || node.type === 'Or'" class="inspector__branches">
        <div class="inspector__branches-head">
          <span>Ветки условий ({{ node.conditions?.length ?? 0 }})</span>
          <UiButton size="sm" @click="addBranch">+ Добавить ветку</UiButton>
        </div>

        <div v-for="(cond, idx) in node.conditions ?? []" :key="idx" class="inspector__branch-item">
          <button
            type="button"
            class="inspector__branch-link"
            @click="emit('selectPath', [...target.path, 'conditions', idx])"
          >
            #{{ idx + 1 }}: {{ cond.type }}
          </button>
          <button
            v-if="(node.conditions?.length ?? 0) > 1"
            type="button"
            class="inspector__branch-del"
            title="Удалить ветку"
            @click="removeBranch(idx)"
          >
            <UiIcon name="close" :size="13" />
          </button>
        </div>
      </div>

      <p v-else class="inspector__hint">
        Дочерние операнды редактируются при выборе соответствующих веток в дереве слева.
      </p>

      <div v-if="!isSet" class="inspector__wraps">
        <span class="inspector__wraps-title">Обернуть текущий узел</span>
        <div class="inspector__wraps-row">
          <UiButton size="sm" @click="wrapWithNot">Not (Отрицание)</UiButton>
          <UiButton size="sm" @click="wrapWithAnd">And (Добавить условие)</UiButton>
        </div>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.inspector {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.inspector__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-width: 0;
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
  user-select: none;
}

.inspector__tag {
  flex: none;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.inspector__tag--set {
  background: color-mix(in srgb, var(--color-success) 16%, transparent);
  color: var(--color-success);
}

.inspector__tag--ast {
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.inspector__path {
  min-width: 0;
  overflow: hidden;
  direction: rtl;
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.inspector__nav {
  display: flex;
}

.inspector__up-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.inspector__up-btn:hover {
  border-color: var(--color-accent);
  color: var(--color-text);
}

.inspector__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}

.inspector__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 600;
  user-select: none;
}

.inspector__select,
.inspector__input {
  height: var(--control-height-md);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.inspector__input--mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.inspector__select:focus,
.inspector__input:focus {
  outline: none;
  border-color: var(--color-accent);
}

.inspector__branches {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.inspector__branches-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 700;
  user-select: none;
}

.inspector__branch-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.inspector__branch-link {
  flex: 1;
  padding: 6px 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.inspector__branch-link:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.inspector__branch-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text-muted);
  cursor: pointer;
}

.inspector__branch-del:hover {
  border-color: var(--color-danger);
  color: var(--color-danger);
}

.inspector__hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  line-height: 1.45;
}

.inspector__wraps {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
  user-select: none;
}

.inspector__wraps-title {
  color: var(--color-text-muted);
  font-size: 11.5px;
  font-weight: 700;
}

.inspector__wraps-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
