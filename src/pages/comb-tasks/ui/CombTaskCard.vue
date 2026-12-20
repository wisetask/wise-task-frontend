<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import type { TaskAst } from "@/entities/combinatorics";
import { categoryColor } from "@/shared/lib/categoryColor";
import { highlightParts, shortSetBadge } from "../model/combTaskList";

const props = defineProps<{
  task: TaskAst;
  searchQuery: string;
  mark?: "solved" | "tried";
}>();

const catClass = computed(() => `comb-cat-${categoryColor(props.task.metadata.category ?? "")}`);
const nameParts = computed(() => highlightParts(props.task.metadata.name, props.searchQuery));
const setBadge = computed(() => shortSetBadge(props.task.sourceSet));

const isLegacy = computed(
  () =>
    props.task.systemInfo?.sourceFormat === "legacy-xml" ||
    Boolean(props.task.systemInfo?.isAutoConverted),
);
</script>

<template>
  <RouterLink
    class="comb-task-card"
    :class="catClass"
    :to="{ name: 'comb-task', params: { id: task.id } }"
  >
    <div class="comb-task-card__top">
      <span
        v-if="mark !== undefined"
        class="comb-task-card__mark"
        :class="`comb-task-card__mark--${mark}`"
      >
        <svg v-if="mark === 'solved'" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
        </svg>
        <svg v-else viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="3" />
        </svg>
        {{ mark === "solved" ? "Решена" : "В процессе" }}
      </span>

      <span v-if="task.metadata.category" class="comb-task-card__category">
        {{ task.metadata.category }}
      </span>

      <span class="comb-task-card__model-chip">{{ setBadge }}</span>

      <span
        v-if="isLegacy"
        class="comb-task-card__legacy-badge"
        title="Задача конвертирована из старого XML-сборника"
      >
        legacy
      </span>

      <span v-for="tag in task.metadata.tags ?? []" :key="tag" class="comb-task-card__tag">
        #{{ tag }}
      </span>
    </div>

    <span class="comb-task-card__name">
      <template v-for="(part, idx) in nameParts" :key="idx">
        <mark v-if="part.match" class="comb-task-card__highlight">{{ part.text }}</mark>
        <template v-else>{{ part.text }}</template>
      </template>
    </span>

    <span v-if="task.metadata.desc" class="comb-task-card__desc">
      {{ task.metadata.desc }}
    </span>

    <svg class="comb-task-card__go" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6 L15 12 L9 18" />
    </svg>
  </RouterLink>
</template>

<style scoped>
.comb-task-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4) 52px var(--space-4) var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-card);
  text-decoration: none;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    transform var(--duration) var(--ease-spring),
    box-shadow var(--duration) var(--ease-out);
}

.comb-task-card::before {
  content: "";
  position: absolute;
  top: var(--space-3);
  bottom: var(--space-3);
  left: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--cat, var(--color-accent));
  transform: scaleY(0);
  transition: transform var(--duration) var(--ease-spring);
}

.comb-task-card:hover {
  border-color: var(--cat, var(--color-accent));
  box-shadow: var(--shadow-popover);
  transform: translateY(-2px);
}

.comb-task-card:hover::before,
.comb-task-card:focus-visible::before {
  transform: scaleY(1);
}

.comb-task-card__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.comb-task-card__category {
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--cat, var(--color-accent)) 16%, transparent);
  color: var(--cat, var(--color-accent));
  font-size: 12px;
  font-weight: 700;
}

.comb-task-card__model-chip {
  padding: 2px 7px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-page);
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 600;
}

.comb-task-card__tag {
  color: var(--color-text-muted);
  font-size: 12px;
}

.comb-task-card__mark {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px var(--space-2) 2px 5px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.comb-task-card__mark svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.comb-task-card__mark--solved {
  background: color-mix(in srgb, var(--color-solved) 15%, transparent);
  color: var(--color-solved);
}

.comb-task-card__mark--tried {
  background: color-mix(in srgb, var(--color-accent-secondary) 16%, transparent);
  color: var(--color-accent-secondary);
}

.comb-task-card__mark--tried svg {
  fill: currentColor;
}

.comb-task-card__legacy-badge {
  padding: 2px 7px;
  border: 1px dashed color-mix(in srgb, var(--color-text-muted) 45%, transparent);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: lowercase;
}

.comb-task-card__name {
  font-size: var(--font-size-lg);
  font-weight: 700;
  line-height: 1.35;
  transition: color var(--duration-fast) var(--ease-out);
}

.comb-task-card:hover .comb-task-card__name {
  color: var(--color-accent);
}

.comb-task-card__highlight {
  padding: 0 2px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--color-accent) 26%, transparent);
  color: inherit;
}

.comb-task-card__desc {
  display: -webkit-box;
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--font-size-md);
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.comb-task-card__go {
  position: absolute;
  top: 50%;
  right: var(--space-4);
  width: 22px;
  height: 22px;
  margin-top: -11px;
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0;
  transform: translateX(-8px);
  transition:
    opacity var(--duration-fast) var(--ease-out),
    transform var(--duration) var(--ease-spring);
}

.comb-task-card:hover .comb-task-card__go,
.comb-task-card:focus-visible .comb-task-card__go {
  opacity: 1;
  transform: none;
}

.comb-cat-0 {
  --cat: var(--color-accent);
}
.comb-cat-1 {
  --cat: #2563eb;
}
.comb-cat-2 {
  --cat: #7c3aed;
}
.comb-cat-3 {
  --cat: #d97706;
}
.comb-cat-4 {
  --cat: #e11d48;
}
.comb-cat-5 {
  --cat: #0891b2;
}
</style>
