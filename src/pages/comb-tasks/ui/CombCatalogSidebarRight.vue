<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import type { TaskAst } from "@/entities/combinatorics";
import { UiIcon } from "@/shared/ui";
import { pluralRu } from "../model/combTaskList";
import type { RecentCombTask } from "../model/useCombTaskCatalog";

const props = defineProps<{
  matchingCount: number;
  recentTasks: RecentCombTask[];
  solvedIds: ReadonlySet<string>;
  pickRandom: () => TaskAst | null;
}>();

const emit = defineEmits<{
  clearRecent: [];
}>();

const router = useRouter();
const rolling = ref(false);

const luckHint = computed(() => {
  if (props.matchingCount === 0) return "Нет подходящих задач";
  return `Из ${props.matchingCount} ${pluralRu(props.matchingCount, "задачи", "задач", "задач")}`;
});

function onLuckyClick() {
  if (rolling.value || props.matchingCount === 0) return;
  const chosen = props.pickRandom();
  if (!chosen) return;

  rolling.value = true;
  window.setTimeout(() => {
    rolling.value = false;
    router.push({ name: "comb-task", params: { id: chosen.id } });
  }, 420);
}
</script>

<template>
  <aside class="comb-side-right" aria-label="Дополнительно">
    <section class="comb-side-right__card comb-side-right__card--luck">
      <button
        type="button"
        class="comb-side-right__luck"
        :class="{ 'comb-side-right__luck--rolling': rolling }"
        :disabled="matchingCount === 0"
        @click="onLuckyClick"
      >
        <svg class="comb-side-right__die" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" />
          <circle cx="10" cy="10" r="2.4" />
          <circle cx="22" cy="10" r="2.4" />
          <circle cx="16" cy="16" r="2.4" />
          <circle cx="10" cy="22" r="2.4" />
          <circle cx="22" cy="22" r="2.4" />
        </svg>
        <span class="comb-side-right__luck-words">
          <span class="comb-side-right__luck-title">Случайная задача</span>
          <span class="comb-side-right__luck-sub">{{ luckHint }}</span>
        </span>
      </button>
    </section>

    <section class="comb-side-right__card">
      <div class="comb-side-right__head">
        <p class="comb-side-right__title">Конструктор задач</p>
      </div>
      <p class="comb-side-right__desc">
        Создайте свою комбинаторную задачу с AST-верификатором и проверьте её перебором.
      </p>
      <RouterLink :to="{ name: 'comb-constructor' }" class="comb-side-right__cta">
        <UiIcon name="constructor" :size="15" />
        <span>Открыть конструктор</span>
      </RouterLink>
    </section>

    <section v-if="recentTasks.length > 0" class="comb-side-right__card">
      <div class="comb-side-right__head">
        <p class="comb-side-right__title">Недавно открытые</p>
        <button type="button" class="comb-side-right__clear" @click="emit('clearRecent')">
          Очистить
        </button>
      </div>

      <ul class="comb-side-right__recent">
        <li v-for="item in recentTasks" :key="item.id">
          <RouterLink
            class="comb-side-right__recent-link"
            :to="{ name: 'comb-task', params: { id: item.id } }"
            :title="item.name"
          >
            <svg
              v-if="solvedIds.has(item.id)"
              class="comb-side-right__recent-solved"
              viewBox="0 0 24 24"
              aria-label="решена"
            >
              <path d="M5 12.5 L10 17.5 L19 7" />
            </svg>
            <svg v-else viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 7.5 V12 L15 14" />
            </svg>
            <span class="comb-side-right__recent-text">{{ item.name || "Без названия" }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </aside>
</template>

<style scoped>
.comb-side-right {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  user-select: none;
}

.comb-side-right__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(
      120% 80% at 100% 0%,
      color-mix(in srgb, var(--color-accent) 9%, transparent),
      transparent 60%
    ),
    var(--color-surface);
  transition:
    border-color var(--duration) var(--ease-out),
    transform var(--duration) var(--ease-spring),
    box-shadow var(--duration) var(--ease-out);
}

.comb-side-right__card:hover {
  border-color: color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  box-shadow: var(--shadow-card);
  transform: translateY(-2px);
}

.comb-side-right__card--luck {
  border-color: color-mix(in srgb, var(--color-accent) 55%, var(--color-border));
}

.comb-side-right__luck {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-1);
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.comb-side-right__luck:disabled {
  opacity: 0.5;
  cursor: default;
}

.comb-side-right__die {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  transition: transform 360ms var(--ease-spring);
}

.comb-side-right__die rect {
  fill: var(--color-accent-muted);
  stroke: var(--color-accent);
  stroke-width: 2;
}

.comb-side-right__die circle {
  fill: var(--color-accent);
}

.comb-side-right__luck:hover:not(:disabled) .comb-side-right__die {
  transform: rotate(-16deg) scale(1.08);
}

.comb-side-right__luck--rolling .comb-side-right__die {
  animation: comb-die-roll 420ms var(--ease-out);
}

@keyframes comb-die-roll {
  50% {
    transform: rotate(190deg) translateY(-5px) scale(1.1);
  }
  100% {
    transform: rotate(360deg);
  }
}

.comb-side-right__luck-words {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.comb-side-right__luck-title {
  font-weight: 700;
}

.comb-side-right__luck:hover:not(:disabled) .comb-side-right__luck-title {
  color: var(--color-accent);
}

.comb-side-right__luck-sub {
  color: var(--color-text-muted);
  font-size: 12px;
}

.comb-side-right__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.comb-side-right__title {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.comb-side-right__desc {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 12.5px;
  line-height: 1.45;
}

.comb-side-right__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 1px solid color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  border-radius: var(--radius-md);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.comb-side-right__cta:hover {
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.comb-side-right__clear {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.comb-side-right__clear:hover {
  color: var(--color-danger);
}

.comb-side-right__recent {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.comb-side-right__recent-link {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 32px;
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    transform var(--duration) var(--ease-spring);
}

.comb-side-right__recent-link:hover {
  background: var(--color-surface-hover);
  transform: translateX(3px);
}

.comb-side-right__recent-link svg {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  fill: none;
  stroke: var(--color-text-muted);
  stroke-width: 2;
  stroke-linecap: round;
}

.comb-side-right__recent-solved {
  stroke: var(--color-success) !important;
  stroke-width: 2.5 !important;
}

.comb-side-right__recent-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
