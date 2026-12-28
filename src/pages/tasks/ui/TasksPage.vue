<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useUserStore } from "@/entities/user";
import { backdropsAllowed } from "@/shared/lib/backdrops";
import { canExpand, expandGhost } from "@/shared/lib/expandGhost";
import { forgetRecentTasks, readRecentTasks, type RecentTask } from "@/shared/lib/recentTasks";
import { staggerDelay } from "@/shared/lib/stagger";
import { useHoverPreview } from "@/shared/lib/useHoverPreview";
import { usePageLayout } from "@/shared/lib/usePageLayout";
import { useReachEnd } from "@/shared/lib/useReachEnd";
import { UiButton, UiChips } from "@/shared/ui";
import { wantsKonigsberg } from "../model/searchMotion";
import { foundText, loadErrorText, randomTask, type TaskListItem } from "../model/taskList";
import { useCardLinks } from "../model/useCardLinks";
import { useCountUp } from "../model/useCountUp";
import { usePageScroll } from "../model/usePageScroll";
import { useSeenTasks } from "../model/useSeenTasks";
import { useTaskList } from "../model/useTaskList";
import { useTaskMarks } from "../model/useTaskMarks";
import { useTaskSearch } from "../model/useTaskSearch";
import CardLinks from "./CardLinks/CardLinks.vue";
import KonigsbergScene from "./KonigsbergScene.vue";
import LoadingDots from "./LoadingDots/LoadingDots.vue";
import LuckyTask from "./LuckyTask/LuckyTask.vue";
import RecentRow from "./RecentRow/RecentRow.vue";
import RecentTasks from "./RecentTasks/RecentTasks.vue";
import ScrollTopButton from "./ScrollTopButton/ScrollTopButton.vue";
import TaskCard from "./TaskCard/TaskCard.vue";
import TaskCategories from "./TaskCategories/TaskCategories.vue";
import TaskPreviewPopover from "./TaskPreviewPopover.vue";
import TasksBackdrop from "./TasksBackdrop.vue";
import TaskSearch from "./TaskSearch/TaskSearch.vue";
import TasksEmpty from "./TasksEmpty/TasksEmpty.vue";
import TasksHeader from "./TasksHeader/TasksHeader.vue";
import TaskSkeletons from "./TaskSkeletons/TaskSkeletons.vue";

const PREVIEW_WIDTH = 340;
const PREVIEW_HEIGHT = 420;
const CARDS_IN_WAVE = 20;
const CARDS_IN_LINK_WAVE = 24;

const router = useRouter();
const userStore = useUserStore();
const { tasks, totalCount, hasNext, loading, error, generation, search, loadMore, pickRandom } =
  useTaskList();
const {
  filter,
  appliedFilter,
  activeCategory,
  searching,
  runSearch,
  clearName,
  clearCategory,
  pickCategory,
  resetFilter,
} = useTaskSearch(loading, search);
const { examples, chipCategories, sideCategories } = useSeenTasks(tasks);
const { marks, load: loadMarks } = useTaskMarks();
const { preview, schedule, hide } = useHoverPreview<TaskListItem>(PREVIEW_WIDTH, PREVIEW_HEIGHT);

const root = ref<HTMLElement | null>(null);
const page = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
const sentinel = ref<HTMLElement | null>(null);
const recent = ref<RecentTask[]>(readRecentTasks());

const { hasSides, isPhone } = usePageLayout(root);
const shownCount = useCountUp(totalCount);
const linkScene = useCardLinks(page, list);
const { scroller, stuck, showTop, scrollToTop } = usePageScroll(page, hide);
useReachEnd(sentinel, onLoadMore);

const backdrops = computed(() => backdropsAllowed());
const showKonigsberg = computed(() =>
  wantsKonigsberg(appliedFilter.value.name, searching.value ? null : totalCount.value),
);

const chips = computed(() => {
  const active = activeCategory.value;
  if (!isPhone.value || active === "" || chipCategories.value.includes(active)) {
    return chipCategories.value;
  }
  return [active, ...chipCategories.value];
});

const countText = computed(() => {
  if (shownCount.value === null) {
    return "";
  }
  const found = foundText(shownCount.value);
  if (totalCount.value === null || tasks.value.length >= totalCount.value) {
    return found;
  }
  return found + ", показано " + tasks.value.length;
});

watch(() => userStore.user?.id ?? "", loadMarks, { immediate: true });

function onLoadMore() {
  if (list.value !== null && hasNext.value && !loading.value && error.value === null) {
    loadMore(appliedFilter.value);
  }
}

async function pickLucky(): Promise<TaskListItem | null> {
  return (await pickRandom(appliedFilter.value)) ?? randomTask(tasks.value);
}

function openLucky(task: TaskListItem, button: HTMLElement | null) {
  if (button !== null) {
    expandGhost(button, scroller.value, task.name);
  }
  router.push({ name: "task", params: { id: task.id } });
}

function openTask(task: { name: string }, event: MouseEvent) {
  hide();
  if (canExpand(event) && event.currentTarget instanceof HTMLElement) {
    expandGhost(event.currentTarget, scroller.value, task.name);
  }
}

function clearRecent() {
  forgetRecentTasks();
  recent.value = [];
}

onMounted(runSearch);
</script>

<template>
  <div ref="root" class="tasks-page" :class="{ 'tasks-page--sides': hasSides }">
    <TasksBackdrop v-if="backdrops" :category="activeCategory" />
    <TaskCategories
      v-if="hasSides"
      class="tasks-page__side"
      :categories="sideCategories"
      :active="activeCategory"
      @pick="pickCategory"
    />

    <main ref="page" class="tasks">
      <TasksHeader :backdrops="backdrops">
        <template v-if="!hasSides" #default>
          <LuckyTask compact :total="totalCount" :pick="pickLucky" @open="openLucky" />
        </template>
      </TasksHeader>
      <TaskSearch
        v-model:name="filter.name"
        v-model:category="filter.category"
        :loading="loading"
        :stuck="stuck"
        :examples="examples"
        :name-only="isPhone"
        @search="runSearch"
        @clear-name="clearName"
        @clear-category="clearCategory"
      />
      <UiChips
        v-if="!hasSides && chips.length > 0"
        :options="chips"
        :active="activeCategory"
        :row="isPhone"
        label="Частые категории"
        @pick="pickCategory"
      />
      <RecentRow
        v-if="!hasSides && recent.length > 0"
        :tasks="recent"
        :marks="marks"
        @clear="clearRecent"
        @open="openTask"
      />

      <p v-if="countText !== '' && error === null" class="tasks__count" aria-live="polite">
        {{ countText }}
      </p>

      <KonigsbergScene v-if="showKonigsberg" />

      <Transition name="tasks-swap" mode="out-in">
        <div
          v-if="error !== null"
          key="error"
          class="tasks__message tasks__message--error"
          role="alert"
        >
          <span>{{ loadErrorText(error) }}</span>
          <UiButton size="sm" @click="runSearch">Повторить</UiButton>
        </div>

        <TaskSkeletons
          v-else-if="loading && tasks.length === 0"
          key="skeleton"
          class="tasks__list"
        />

        <TasksEmpty
          v-else-if="tasks.length === 0"
          key="empty"
          :filter="appliedFilter"
          @reset="resetFilter"
        />

        <ul
          v-else
          ref="list"
          :key="'list-' + generation"
          class="tasks__list"
          :class="{ 'tasks__list--stale': searching, 'tasks__list--linked': linkScene !== null }"
        >
          <li
            v-for="(task, index) in tasks"
            :key="task.id"
            class="tasks__item"
            :style="{
              animationDelay: staggerDelay(index % CARDS_IN_WAVE, 30),
              '--link-index': index % CARDS_IN_LINK_WAVE,
            }"
          >
            <TaskCard
              :task="task"
              :mark="marks[task.id]"
              :query="appliedFilter.name"
              @pointerenter="schedule(task, $event)"
              @pointerleave="hide"
              @click="openTask(task, $event)"
            />
          </li>
        </ul>
      </Transition>

      <CardLinks :scene="linkScene" />
      <div ref="sentinel" class="tasks__sentinel" aria-hidden="true" />

      <LoadingDots v-if="loading && !searching && tasks.length > 0" />
      <UiButton
        v-else-if="hasNext && error === null && tasks.length > 0"
        class="tasks__more"
        @click="onLoadMore"
      >
        Показать ещё
      </UiButton>

      <TaskPreviewPopover
        v-if="preview !== null"
        :key="preview.item.id"
        :task="preview.item"
        :left="preview.left"
        :top="preview.top"
      />
      <ScrollTopButton :shown="showTop" @click="scrollToTop" />
    </main>

    <aside v-if="hasSides" class="tasks-page__side" aria-label="Ещё">
      <LuckyTask :total="totalCount" :pick="pickLucky" @open="openLucky" />
      <RecentTasks
        v-if="recent.length > 0"
        class="tasks-page__recent"
        :tasks="recent"
        :marks="marks"
        @clear="clearRecent"
        @open="openTask"
      />
    </aside>
  </div>
</template>

<style scoped src="./TasksPage.css"></style>
