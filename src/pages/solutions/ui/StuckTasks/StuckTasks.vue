<script setup lang="ts">
import { RouterLink } from "vue-router";
import { sideStaggerDelay } from "@/shared/lib/stagger";
import { UiScrollRow, UiSideCard } from "@/shared/ui";
import { attemptsText, type TaskGroup } from "../../model/solutionList";
import AttemptStar from "../AttemptStar.vue";

const STAR_ATTEMPTS = 10;

defineProps<{ groups: TaskGroup[]; hasSolutions: boolean; row?: boolean }>();
</script>

<template>
  <UiSideCard class="stuck-tasks" title="Стоит вернуться">
    <p v-if="groups.length === 0" class="stuck-tasks__note">
      {{
        hasSolutions
          ? "Все начатые задачи решены."
          : "Здесь появятся задачи, которые пока не получились."
      }}
    </p>
    <component
      :is="row ? UiScrollRow : 'ul'"
      v-else
      :tag="row ? 'ul' : undefined"
      :class="row ? 'stuck-tasks__row' : 'stuck-tasks__list'"
    >
      <li
        v-for="(group, index) in groups"
        :key="group.key"
        class="stuck-tasks__item"
        :style="{ animationDelay: sideStaggerDelay(index) }"
      >
        <RouterLink
          v-if="group.taskId !== null"
          class="stuck-tasks__link"
          :to="{ name: 'task', params: { id: group.taskId } }"
          :title="group.taskName"
        >
          <AttemptStar :attempts="group.attempts.slice(-STAR_ATTEMPTS)" />
          <span class="stuck-tasks__words">
            <span class="stuck-tasks__name">{{ group.taskName }}</span>
            <span class="stuck-tasks__meta">
              {{ attemptsText(group.attempts.length)
              }}<template v-if="!row">, пока без верной</template>
            </span>
          </span>
        </RouterLink>
      </li>
    </component>
  </UiSideCard>
</template>

<style scoped src="./StuckTasks.css"></style>
