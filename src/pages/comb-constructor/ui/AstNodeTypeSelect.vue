<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { UiIcon } from "@/shared/ui";
import { AST_TYPE_GROUPS, SET_TYPE_OPTIONS } from "../model/astFactories";

const props = defineProps<{
  isSet: boolean;
  value: string;
}>();

const emit = defineEmits<{
  change: [nextType: string];
}>();

const open = ref(false);
const search = ref("");
const rootRef = ref<HTMLElement | null>(null);
const searchRef = ref<HTMLInputElement | null>(null);

interface OptionGroup {
  label: string;
  items: Array<{ value: string; name: string; desc: string }>;
}

const groups = computed<OptionGroup[]>(() => {
  if (props.isSet) {
    return [
      {
        label: "Множества (sourceSet)",
        items: SET_TYPE_OPTIONS.map((o) => ({
          value: o.value,
          name: o.short,
          desc: o.label,
        })),
      },
    ];
  }
  return AST_TYPE_GROUPS.map((g) => ({
    label: g.group,
    items: g.items.map((item) => {
      const [name, ...rest] = item.label.split(" — ");
      return {
        value: item.value,
        name: name.trim(),
        desc: rest.join(" — ").trim(),
      };
    }),
  }));
});

const filteredGroups = computed<OptionGroup[]>(() => {
  const q = search.value.trim().toLocaleLowerCase("ru");
  if (!q) return groups.value;
  return groups.value
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          i.name.toLocaleLowerCase("ru").includes(q) ||
          i.desc.toLocaleLowerCase("ru").includes(q) ||
          g.label.toLocaleLowerCase("ru").includes(q),
      ),
    }))
    .filter((g) => g.items.length > 0);
});

const currentOption = computed(() => {
  for (const g of groups.value) {
    const found = g.items.find((i) => i.value === props.value);
    if (found) return found;
  }
  return { value: props.value, name: props.value, desc: "" };
});

function toggle() {
  open.value = !open.value;
  if (open.value) {
    search.value = "";
    nextTick(() => searchRef.value?.focus());
  }
}

function select(val: string) {
  open.value = false;
  if (val !== props.value) {
    emit("change", val);
  }
}

function onClickOutside(event: MouseEvent) {
  if (open.value && rootRef.value && !rootRef.value.contains(event.target as Node)) {
    open.value = false;
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape" && open.value) {
    event.stopPropagation();
    open.value = false;
  }
}

onMounted(() => {
  document.addEventListener("mousedown", onClickOutside);
  document.addEventListener("keydown", onKeyDown, true);
});

onBeforeUnmount(() => {
  document.removeEventListener("mousedown", onClickOutside);
  document.removeEventListener("keydown", onKeyDown, true);
});
</script>

<template>
  <div ref="rootRef" class="type-select">
    <button
      type="button"
      class="type-select__trigger"
      :class="{ 'type-select__trigger--open': open }"
      @click="toggle"
    >
      <span class="type-select__current">
        <code class="type-select__code" :class="{ 'type-select__code--set': isSet }">
          {{ currentOption.name }}
        </code>
        <span v-if="currentOption.desc" class="type-select__desc">
          {{ currentOption.desc }}
        </span>
      </span>
      <UiIcon name="chevronDown" :size="14" class="type-select__chevron" />
    </button>

    <div v-if="open" class="type-select__popover">
      <div class="type-select__search-wrap">
        <input
          ref="searchRef"
          v-model="search"
          type="text"
          class="type-select__search"
          placeholder="Поиск типа узла..."
        />
      </div>

      <div class="type-select__list">
        <div v-if="filteredGroups.length === 0" class="type-select__empty">Ничего не найдено</div>

        <div v-for="group in filteredGroups" :key="group.label" class="type-select__group">
          <div class="type-select__group-label">{{ group.label }}</div>
          <button
            v-for="item in group.items"
            :key="item.value"
            type="button"
            class="type-select__option"
            :class="{ 'type-select__option--active': item.value === value }"
            @click="select(item.value)"
          >
            <code class="type-select__opt-name">{{ item.name }}</code>
            <span class="type-select__opt-desc">{{ item.desc }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.type-select {
  position: relative;
  width: 100%;
}

.type-select__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 36px;
  padding: 5px 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.type-select__trigger:hover,
.type-select__trigger--open {
  border-color: var(--color-accent);
}

.type-select__current {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}

.type-select__code {
  flex: none;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
}

.type-select__code--set {
  background: color-mix(in srgb, var(--color-success) 16%, transparent);
  color: var(--color-success);
}

.type-select__desc {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.type-select__chevron {
  flex: none;
  color: var(--color-text-muted);
  transition: transform 140ms var(--ease-out);
}

.type-select__trigger--open .type-select__chevron {
  transform: rotate(180deg);
}

.type-select__popover {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  max-height: 340px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-popover);
  overflow: hidden;
}

.type-select__search-wrap {
  padding: 6px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface-muted);
}

.type-select__search {
  width: 100%;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  font-size: 12.5px;
}

.type-select__search:focus {
  outline: none;
  border-color: var(--color-accent);
}

.type-select__list {
  flex: 1;
  overflow-y: auto;
  padding: 4px;
}

.type-select__empty {
  padding: 12px;
  color: var(--color-text-muted);
  font-size: 12.5px;
  text-align: center;
}

.type-select__group + .type-select__group {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--color-border);
}

.type-select__group-label {
  padding: 2px 8px 4px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.type-select__option {
  display: flex;
  flex-direction: column;
  gap: 1px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.type-select__option:hover {
  background: var(--color-surface-hover);
}

.type-select__option--active {
  background: var(--color-accent-muted);
}

.type-select__opt-name {
  color: var(--color-accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
}

.type-select__opt-desc {
  color: var(--color-text-muted);
  font-size: 11.5px;
}
</style>
