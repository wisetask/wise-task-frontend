<script setup lang="ts">
import { RouterLink } from "vue-router";
import { categoryStyle } from "@/shared/lib/categoryColor";
import { motionAllowed } from "@/shared/lib/motion";
import { moveSpotlight } from "@/shared/lib/moveSpotlight";
import { TaskGraphThumb } from "@/widgets/task-view";
import { tiltAngles } from "../../model/searchMotion";
import { authorInitials, highlightParts, type TaskListItem } from "../../model/taskList";
import type { TaskMark } from "../../model/taskMarks";
import TaskMarkBadge from "../TaskMarkBadge/TaskMarkBadge.vue";

defineProps<{ task: TaskListItem; mark?: TaskMark; query: string }>();

function tilt(card: HTMLElement, x: number, y: number) {
  card.style.setProperty("--tilt-x", x + "deg");
  card.style.setProperty("--tilt-y", y + "deg");
}

function onMove(event: PointerEvent) {
  if (!motionAllowed() || !(event.currentTarget instanceof HTMLElement)) {
    return;
  }
  const spot = moveSpotlight(event.currentTarget, event);
  const angles = tiltAngles(spot.x, spot.y, spot.width, spot.height);
  tilt(event.currentTarget, angles.x, angles.y);
}

function onLeave(event: PointerEvent) {
  if (event.currentTarget instanceof HTMLElement) {
    tilt(event.currentTarget, 0, 0);
  }
}
</script>

<template>
  <RouterLink
    class="task-card"
    :style="categoryStyle(task.category)"
    :to="{ name: 'task', params: { id: task.id } }"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <TaskGraphThumb class="task-card__thumb" :task-id="task.id" />
    <span
      v-if="task.category !== '' || !task.isPublic || mark !== undefined"
      class="task-card__top"
    >
      <TaskMarkBadge v-if="mark !== undefined" :mark="mark" />
      <span v-if="task.category !== ''" class="task-card__category">
        {{ task.category }}
      </span>
      <span v-if="!task.isPublic" class="task-card__hidden">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M3 3 L21 21 M10.5 6.2 C11 6.1 11.5 6 12 6 C17 6 20 12 20 12 C19.4 13.2 18.6 14.3 17.6 15.2 M14.1 14.2 A3 3 0 0 1 9.8 9.9 M6.4 7.6 C4.6 9 4 12 4 12 C4 12 7 18 12 18 C13.6 18 15 17.4 16.2 16.6"
          />
        </svg>
        Видна не всем
      </span>
    </span>
    <span class="task-card__name">
      <template v-for="(part, position) in highlightParts(task.name, query)" :key="position">
        <mark v-if="part.match" class="task-card__match">{{ part.text }}</mark>
        <template v-else>{{ part.text }}</template>
      </template>
    </span>
    <span v-if="task.description !== ''" class="task-card__description">
      {{ task.description }}
    </span>
    <span v-if="task.author !== ''" class="task-card__author">
      <span class="task-card__avatar" aria-hidden="true">{{ authorInitials(task.author) }}</span>
      {{ task.author }}
    </span>
    <svg class="task-card__go" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6 L15 12 L9 18" />
    </svg>
  </RouterLink>
</template>

<style scoped src="./TaskCard.css"></style>
