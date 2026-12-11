<script setup lang="ts">
import { computed } from "vue";
import { ICONS, type IconName } from "./icons";

const props = withDefaults(
  defineProps<{
    name: IconName;
    size?: number | string;
  }>(),
  { size: 18 },
);

const content = computed(() => ICONS[props.name]);
</script>

<template>
  <svg
    class="ui-icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    v-html="content"
  />
</template>

<style scoped>
.ui-icon {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
</style>
