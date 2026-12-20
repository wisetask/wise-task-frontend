<script setup lang="ts">
import { computed } from "vue";
import type { AstNode, SetNode } from "@/entities/combinatorics";
import { UiButton, UiIcon } from "@/shared/ui";
import {
  AST_TYPE_GROUPS,
  cloneNode,
  createDefaultAstNode,
  createDefaultSetNode,
  getChildEntries,
  SET_TYPE_OPTIONS,
  summarizeAstNode,
  summarizeSetNode,
  type AstNodeType,
  type SelectedTarget,
  type SetNodeType,
  type VisibleTreeItem,
} from "../model/astFactories";

const props = defineProps<{
  target: SelectedTarget;
  node: SetNode | AstNode | null;
  selectedItems: VisibleTreeItem[];
  itemLength?: number | null;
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

interface BreadcrumbItem {
  label: string;
  path: Array<string | number>;
}

const breadcrumbs = computed<BreadcrumbItem[]>(() => {
  const items: BreadcrumbItem[] = [{ label: "Корень", path: [] }];
  const raw = props.target.path;
  for (let i = 0; i < raw.length; i++) {
    const seg = raw[i];
    if (
      (seg === "conditions" || seg === "dimensions" || seg === "sets") &&
      typeof raw[i + 1] === "number"
    ) {
      const idx = Number(raw[i + 1]);
      items.push({ label: `#${idx + 1}`, path: raw.slice(0, i + 2) });
      i++;
    } else {
      items.push({ label: String(seg), path: raw.slice(0, i + 1) });
    }
  }
  return items;
});

const singleChildLinks = computed(() => {
  if (!props.node) return [];
  const t = props.node.type;
  if (t === "And" || t === "Or" || t === "DecartSet" || t === "UnionSet") {
    return [];
  }
  return getChildEntries(props.target.kind, props.node, props.target.path).map((entry) => ({
    ...entry,
    summary:
      props.target.kind === "set"
        ? summarizeSetNode(entry.node as SetNode)
        : summarizeAstNode(entry.node as AstNode),
  }));
});

function parseScalarInput(raw: string): unknown {
  const trimmed = raw.trim();
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  try {
    return JSON.parse(trimmed);
  } catch {
    return raw;
  }
}

function formatScalarValue(val: unknown): string {
  return typeof val === "object" && val !== null ? JSON.stringify(val) : String(val);
}

function patchChildConstOrVar(childKey: string, nextValue: string) {
  if (!props.node || isSet.value) return;
  const rec = props.node as unknown as Record<string, unknown>;
  const child = rec[childKey] as AstNode | undefined;
  if (!child || typeof child !== "object") return;

  if (child.type === "Const") {
    patch({ [childKey]: { ...child, type: "Const", value: parseScalarInput(nextValue) } });
  } else if (child.type === "Var") {
    patch({ [childKey]: { ...child, type: "Var", name: nextValue } });
  }
}

const nodeComment = computed({
  get() {
    return typeof props.node?.comment === "string" ? props.node.comment : "";
  },
  set(raw: string) {
    if (!props.node) return;
    if (raw.trim() === "") {
      const next = { ...props.node };
      delete next.comment;
      emit("update", next);
    } else {
      patch({ comment: raw });
    }
  },
});

function onChangeType(event: Event) {
  const val = (event.target as HTMLSelectElement).value;
  const existingComment = props.node?.comment;
  const next = isSet.value
    ? createDefaultSetNode(val as SetNodeType)
    : createDefaultAstNode(val as AstNodeType);
  if (existingComment) {
    next.comment = existingComment;
  }
  emit("update", next);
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
    return formatScalarValue(props.node.value);
  },
  set(raw: string) {
    patch({ value: parseScalarInput(raw) });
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

function addSubstitution() {
  if (!props.node || props.node.type !== "DistinctSet") return;
  const len = props.itemLength && props.itemLength > 0 ? props.itemLength : 4;
  const shifted = Array.from({ length: len }, (_, i) => ((i + 1) % len) + 1);
  patch({ substitutions: [...(props.node.substitutions ?? []), shifted] });
}

function updateSubstitution(idx: number, raw: string) {
  if (!props.node || props.node.type !== "DistinctSet") return;
  const parsed = raw
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1);
  const next = [...(props.node.substitutions ?? [])];
  next[idx] = parsed;
  patch({ substitutions: next });
}

function removeSubstitution(idx: number) {
  if (!props.node || props.node.type !== "DistinctSet") return;
  const next = (props.node.substitutions ?? []).filter((_, i) => i !== idx);
  if (next.length === 0) {
    const copy = { ...props.node };
    delete copy.substitutions;
    emit("update", copy);
  } else {
    patch({ substitutions: next });
  }
}

function toggleParityTarget() {
  if (!props.node || (props.node.type !== "Even" && props.node.type !== "Odd")) return;
  if (props.node.target === undefined) {
    patch({
      target: {
        type: "GetItem",
        target: { type: "Var", name: "item" },
        index: { type: "Const", value: 0 },
      },
    });
  } else {
    const next = { ...props.node };
    delete next.target;
    emit("update", next);
  }
}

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

      <nav class="inspector__crumbs" aria-label="Путь к узлу">
        <template v-for="(crumb, idx) in breadcrumbs" :key="idx">
          <span v-if="idx > 0" class="inspector__crumb-sep">›</span>
          <button
            type="button"
            class="inspector__crumb"
            :class="{ 'inspector__crumb--current': idx === breadcrumbs.length - 1 }"
            :disabled="idx === breadcrumbs.length - 1"
            @click="emit('selectPath', crumb.path)"
          >
            {{ crumb.label }}
          </button>
        </template>
      </nav>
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

      <label class="inspector__field">
        <span>Комментарий (отображается в дереве и JSON)</span>
        <input
          v-model="nodeComment"
          type="text"
          class="inspector__input"
          placeholder="Например: берёт максимальное число по масти"
        />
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

      <div v-else-if="node.type === 'DistinctSet'" class="inspector__branches">
        <div class="inspector__branches-head">
          <span>Базисные 1-based подстановки ({{ node.substitutions?.length ?? 0 }})</span>
          <UiButton size="sm" @click="addSubstitution">+ Подстановка</UiButton>
        </div>

        <p
          v-if="!node.substitutions || node.substitutions.length === 0"
          class="inspector__index-tip"
        >
          Без подстановок <code>DistinctSet</code> оставляет уникальные кортежи (тривиальная
          группа).
        </p>

        <div
          v-for="(perm, idx) in node.substitutions ?? []"
          :key="idx"
          class="inspector__branch-item"
        >
          <input
            type="text"
            class="inspector__input inspector__input--mono"
            style="flex: 1"
            placeholder="2, 3, 4, 1"
            :value="perm.join(', ')"
            @change="updateSubstitution(idx, ($event.target as HTMLInputElement).value)"
          />
          <button
            type="button"
            class="inspector__branch-del"
            title="Удалить подстановку"
            @click="removeSubstitution(idx)"
          >
            <UiIcon name="close" :size="13" />
          </button>
        </div>
      </div>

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
            #{{ idx + 1 }}: {{ item.type }} {{ summarizeSetNode(item) }}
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

      <div v-else-if="node.type === 'Even' || node.type === 'Odd'" class="inspector__branches">
        <div class="inspector__branches-head">
          <span>Проверяемое значение</span>
          <UiButton size="sm" @click="toggleParityTarget">
            {{ node.target === undefined ? "Указать выражение (target)" : "Проверять item" }}
          </UiButton>
        </div>
        <p v-if="node.target === undefined" class="inspector__index-tip">
          Сейчас проверяется непосредственно переменная <code>item</code>.
        </p>
      </div>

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
        <div class="inspector__row">
          <label class="inspector__field">
            <span>Переменная (var)</span>
            <input
              type="text"
              class="inspector__input inspector__input--mono"
              :value="node.var"
              @input="patch({ var: ($event.target as HTMLInputElement).value || 'i' })"
            />
          </label>
          <label class="inspector__field">
            <span>Шаг (step)</span>
            <input
              type="number"
              class="inspector__input"
              placeholder="1"
              :value="typeof node.range.step === 'number' ? node.range.step : ''"
              @input="
                const r = ($event.target as HTMLInputElement).value;
                patch({
                  range: {
                    ...node.range,
                    step: r === '' ? undefined : Number(r) || 1,
                  },
                });
              "
            />
          </label>
        </div>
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
        <p v-if="itemLength != null && itemLength > 0" class="inspector__index-tip">
          Индексация <code>item</code> начинается с 0: доступные индексы
          <code>0..{{ itemLength - 1 }}</code
          >.
        </p>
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
            #{{ idx + 1 }}: {{ cond.type }} {{ summarizeAstNode(cond) }}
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

      <div v-if="singleChildLinks.length > 0" class="inspector__branches">
        <div class="inspector__branches-head">
          <span>Дочерние операнды</span>
        </div>

        <div v-for="child in singleChildLinks" :key="child.key" class="inspector__operand">
          <button
            type="button"
            class="inspector__branch-link"
            @click="emit('selectPath', child.path)"
          >
            <span class="inspector__operand-role">{{ child.role }}:</span>
            <span>{{ child.node.type }}</span>
            <span v-if="child.summary" class="inspector__operand-sum">{{ child.summary }}</span>
          </button>

          <input
            v-if="!isSet && (child.node.type === 'Const' || child.node.type === 'Var')"
            type="text"
            class="inspector__input inspector__input--mono inspector__operand-inline"
            :title="
              child.node.type === 'Const'
                ? 'Быстрое изменение значения константы'
                : 'Быстрое изменение имени переменной'
            "
            :value="
              child.node.type === 'Const' ? formatScalarValue(child.node.value) : child.node.name
            "
            @input="patchChildConstOrVar(child.key, ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>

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
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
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

.inspector__crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px;
  width: 100%;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}

.inspector__crumb-sep {
  color: var(--color-text-muted);
  opacity: 0.6;
}

.inspector__crumb {
  padding: 1px 5px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: var(--color-page);
  color: var(--color-text-muted);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.inspector__crumb:hover:not(:disabled) {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.inspector__crumb--current {
  background: transparent;
  color: var(--color-text);
  font-weight: 700;
  cursor: default;
}

.inspector__multi {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
}

.inspector__multi-badge {
  font-size: var(--font-size-sm);
}

.inspector__multi-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.inspector__multi-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-surface);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
}

.inspector__multi-kind {
  color: var(--color-text-muted);
  font-weight: 700;
}

.inspector__multi-type {
  font-weight: 600;
}

.inspector__multi-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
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

.inspector__index-tip {
  margin: 0;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  background: var(--color-accent-muted);
  color: var(--color-text);
  font-size: 12px;
  line-height: 1.4;
}

.inspector__index-tip code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 700;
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

.inspector__operand {
  display: flex;
  align-items: center;
  gap: 6px;
}

.inspector__operand-role {
  color: var(--color-text-muted);
  font-weight: 600;
}

.inspector__operand-sum {
  color: var(--color-accent);
}

.inspector__operand-inline {
  width: 84px;
  height: 30px;
  padding: 0 8px;
  font-size: 12px;
}

.inspector__branch-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 600;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
