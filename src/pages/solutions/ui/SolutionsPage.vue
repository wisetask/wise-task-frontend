<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { useUserStore } from "@/entities/user";
import { backdropsAllowed } from "@/shared/lib/backdrops";
import { staggerDelay } from "@/shared/lib/stagger";
import { useHoverPreview } from "@/shared/lib/useHoverPreview";
import { usePageLayout } from "@/shared/lib/usePageLayout";
import { useReachEnd } from "@/shared/lib/useReachEnd";
import { UiButton, UiChips, UiSideCard } from "@/shared/ui";
import { recentFeed } from "../model/sideViews";
import {
  emptySolutionsText,
  groupSolutions,
  loadSolutionsErrorText,
  stuckGroups,
  type TaskGroup,
} from "../model/solutionList";
import { useContinueTask } from "../model/useContinueTask";
import { STEP, useSolutionFilter } from "../model/useSolutionFilter";
import { useSolutionList } from "../model/useSolutionList";
import AttemptFeed from "./AttemptFeed.vue";
import SolutionCard from "./SolutionCard/SolutionCard.vue";
import SolutionCategories from "./SolutionCategories/SolutionCategories.vue";
import SolutionPreviewPopover from "./SolutionPreviewPopover.vue";
import SolutionsBackdrop from "./SolutionsBackdrop.vue";
import SolutionsEmpty from "./SolutionsEmpty/SolutionsEmpty.vue";
import SolutionsHeader from "./SolutionsHeader/SolutionsHeader.vue";
import SolutionSkeletons from "./SolutionSkeletons/SolutionSkeletons.vue";
import SolutionsToolbar from "./SolutionsToolbar/SolutionsToolbar.vue";
import StuckTasks from "./StuckTasks/StuckTasks.vue";

const PREVIEW_WIDTH = 340;
const PREVIEW_HEIGHT = 380;
const FEED_SIZE = 8;
const STUCK_SIZE = 4;

const userStore = useUserStore();
const { solutions, loading, error, cut, load } = useSolutionList();
const groups = computed(() => groupSolutions(solutions.value));
const {
  filter,
  query,
  category,
  filtered,
  visible,
  hasMore,
  categories,
  searching,
  foundText,
  pickCategory,
  showMore,
} = useSolutionFilter(groups);
const { continuing, continueFrom } = useContinueTask();
const { preview, schedule, hide } = useHoverPreview<TaskGroup>(PREVIEW_WIDTH, PREVIEW_HEIGHT);

const root = ref<HTMLElement | null>(null);
const { hasSides, isPhone } = usePageLayout(root);
const sentinel = ref<HTMLElement | null>(null);
const hoveredCategory = ref("");
useReachEnd(sentinel, showMore);

const backdrops = computed(() => backdropsAllowed());
const authorId = computed(() => userStore.user?.id ?? "");
const needsSignIn = computed(() => !userStore.isLoading && userStore.user === null);
const stuck = computed(() => stuckGroups(groups.value, STUCK_SIZE));
const feed = computed(() => recentFeed(solutions.value, FEED_SIZE));

function loadMine() {
  if (authorId.value !== "") {
    load(authorId.value);
  }
}

function onCardEnter(group: TaskGroup, event: PointerEvent) {
  hoveredCategory.value = group.category;
  schedule(group, event);
}

function onCardLeave() {
  hoveredCategory.value = "";
  hide();
}

watch(authorId, loadMine, { immediate: true });
watch([filter, query, category], hide);
</script>

<template>
  <div ref="root" class="solutions-page" :class="{ 'solutions-page--sides': hasSides }">
    <SolutionsBackdrop v-if="backdrops" />
    <SolutionCategories
      v-if="hasSides"
      class="solutions-page__side"
      :categories="categories"
      :active="category"
      :hovered="hoveredCategory"
      @pick="pickCategory"
    />

    <main class="solutions">
      <SolutionsHeader />

      <p v-if="needsSignIn" class="solutions__message">
        Решения видны только после входа.
        <RouterLink :to="{ name: 'sign-in', query: { redirect: '/solutions' } }">Войти</RouterLink>
      </p>

      <template v-else>
        <SolutionsToolbar v-model:query="query" v-model:filter="filter" />
        <template v-if="!hasSides">
          <UiChips
            v-if="categories.length > 0"
            :options="categories"
            :active="category"
            :row="isPhone"
            label="Категории"
            @pick="pickCategory"
          />
          <StuckTasks v-if="stuck.length > 0" row :groups="stuck" has-solutions />
        </template>

        <p v-if="groups.length > 0 && error === null" class="solutions__count">
          {{ foundText }}
        </p>

        <Transition name="solutions-swap" mode="out-in">
          <div
            v-if="error !== null"
            key="error"
            class="solutions__message solutions__message--error"
            role="alert"
          >
            <span>{{ loadSolutionsErrorText(error) }}</span>
            <UiButton size="sm" @click="loadMine">Повторить</UiButton>
          </div>

          <SolutionSkeletons
            v-else-if="loading && groups.length === 0"
            key="skeleton"
            class="solutions__list"
          />

          <SolutionsEmpty
            v-else-if="filtered.length === 0 && authorId !== ''"
            key="empty"
            :text="emptySolutionsText(filter, searching)"
          />

          <ul v-else :key="filter + '|' + category" class="solutions__list">
            <li
              v-for="(group, index) in visible"
              :key="group.key"
              class="solutions__item"
              :style="{ animationDelay: staggerDelay(index % STEP, 40) }"
            >
              <SolutionCard
                :group="group"
                :continuing="continuing"
                :compact="isPhone"
                @pointerenter="onCardEnter(group, $event)"
                @pointerleave="onCardLeave"
                @continue="continueFrom(group)"
              />
            </li>
          </ul>
        </Transition>

        <UiButton v-if="hasMore && error === null" class="solutions__more" @click="showMore">
          Показать ещё
        </UiButton>
        <p v-if="cut" class="solutions__note">
          Показаны первые 1000 решений — более старые здесь не видны.
        </p>
      </template>
      <div ref="sentinel" class="solutions__sentinel" aria-hidden="true" />

      <Teleport to="body">
        <SolutionPreviewPopover
          v-if="preview !== null"
          :key="preview.item.key"
          :group="preview.item"
          :left="preview.left"
          :top="preview.top"
        />
      </Teleport>
    </main>

    <aside v-if="hasSides" class="solutions-page__side" aria-label="Ещё">
      <StuckTasks :groups="stuck" :has-solutions="groups.length > 0" />
      <UiSideCard v-if="feed.length > 0" class="solutions-page__feed" title="Лента попыток">
        <AttemptFeed :items="feed" />
      </UiSideCard>
    </aside>
  </div>
</template>

<style scoped src="./SolutionsPage.css"></style>
