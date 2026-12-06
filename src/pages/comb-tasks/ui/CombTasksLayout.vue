<script setup lang="ts">
import { computed, onMounted, provide, ref } from "vue";
import { RouterLink, RouterView, useRoute } from "vue-router";
import { useCombTaskStorage } from "@/entities/combinatorics";
import { UiIcon } from "@/shared/ui";
import CombTaskCatalog from "./CombTaskCatalog.vue";

const SOLVED_KEY = "wt:comb-solved-ids";

function readSolvedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SOLVED_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

const route = useRoute();
const storage = useCombTaskStorage();
const solvedIds = ref<Set<string>>(readSolvedIds());

const hasSelectedTask = computed(() => Boolean(route.params.id));

function markSolved(id: string) {
  if (solvedIds.value.has(id)) return;
  const next = new Set(solvedIds.value);
  next.add(id);
  solvedIds.value = next;
  try {
    localStorage.setItem(SOLVED_KEY, JSON.stringify(Array.from(next)));
  } catch {
    // ignore
  }
}

provide("comb:markSolved", markSolved);

onMounted(() => {
  storage.whenReady();
});
</script>

<template>
  <div
    class="comb-layout"
    :class="hasSelectedTask ? 'comb-layout--has-task' : 'comb-layout--no-task'"
  >
    <!-- Мобильная шапка с кнопкой «Назад к списку», видна только когда открыта задача -->
    <div v-if="hasSelectedTask" class="comb-layout__mobile-bar">
      <RouterLink :to="{ name: 'comb-tasks' }" class="comb-layout__back-btn">
        <UiIcon name="arrowLeft" :size="16" />
        <span>К списку задач</span>
      </RouterLink>
    </div>

    <CombTaskCatalog
      class="comb-layout__catalog"
      :tasks="storage.tasks.value"
      :solved-ids="solvedIds"
    />

    <div class="comb-layout__main">
      <RouterView v-slot="{ Component }">
        <Transition name="comb-pane" mode="out-in">
          <component :is="Component" :key="String(route.params.id ?? 'empty')" />
        </Transition>
      </RouterView>
    </div>
  </div>
</template>

<style scoped>
.comb-layout {
  display: flex;
  width: 100%;
  height: 100%;
  background: var(--color-page);
  overflow: hidden;
}

.comb-layout__mobile-bar {
  display: none;
}

.comb-layout__main {
  display: flex;
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow: hidden;
}

.comb-pane-enter-active {
  transition:
    opacity 200ms var(--ease-out),
    transform 260ms var(--ease-spring);
}

.comb-pane-leave-active {
  transition: opacity 120ms var(--ease-out);
}

.comb-pane-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.comb-pane-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .comb-layout {
    flex-direction: column;
    overflow-y: auto;
  }

  /* Если задача НЕ выбрана: каталог во весь экран, пустая заглушка скрыта */
  .comb-layout--no-task .comb-layout__catalog {
    width: 100%;
    height: 100%;
    max-height: none;
    border-right: none;
    border-bottom: none;
  }

  .comb-layout--no-task .comb-layout__main {
    display: none;
  }

  /* Если задача ВЫБРАНА: каталог скрыт, сверху бар с кнопкой назад + контент задачи */
  .comb-layout--has-task .comb-layout__catalog {
    display: none;
  }

  .comb-layout--has-task .comb-layout__mobile-bar {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    min-height: 56px;
    padding: var(--space-2) var(--space-3) var(--space-2) 60px;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface);
  }

  .comb-layout__back-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    height: 36px;
    padding: 0 var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-page);
    color: var(--color-text);
    font-size: var(--font-size-sm);
    font-weight: 700;
    text-decoration: none;
  }

  .comb-layout__back-btn:hover {
    border-color: var(--color-accent);
  }

  .comb-layout--has-task .comb-layout__main {
    display: flex;
    height: auto;
    overflow: visible;
  }
}
</style>
