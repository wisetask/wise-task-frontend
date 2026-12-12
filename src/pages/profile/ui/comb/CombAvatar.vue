<script setup lang="ts">
import { computed, ref } from "vue";

const props = withDefaults(
  defineProps<{ firstName: string; initials: string; breaking?: boolean }>(),
  { breaking: false },
);

const facts = computed(() => ["Скоро здесь появятся комбинаторные факты о вашем имени"]);

const factIndex = ref(-1);

const fact = computed(() => {
  if (props.breaking) {
    return "Выборка закрыта. До встречи!";
  }
  return factIndex.value === -1 ? "Нажмите на кружок" : facts.value[factIndex.value];
});

function nextFact() {
  factIndex.value = (factIndex.value + 1) % facts.value.length;
}
</script>

<template>
  <div class="comb-avatar" :class="{ 'comb-avatar--breaking': breaking }">
    <div class="comb-avatar__stage">
      <svg class="comb-avatar__svg" viewBox="0 0 170 170" aria-hidden="true">
        <circle class="comb-avatar__orbit" cx="85" cy="85" r="66" />
      </svg>

      <button
        type="button"
        class="comb-avatar__button"
        :disabled="breaking"
        aria-label="Показать комбинаторный факт"
        @click="nextFact"
      >
        {{ initials }}
      </button>
    </div>

    <p
      class="comb-avatar__fact"
      :class="{ 'comb-avatar__fact--hint': factIndex === -1 }"
      aria-live="polite"
    >
      {{ fact }}
    </p>
  </div>
</template>

<style scoped>
.comb-avatar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  width: 190px;
  flex-shrink: 0;
}

.comb-avatar__stage {
  position: relative;
  width: 170px;
  height: 170px;
}

.comb-avatar__svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.comb-avatar__orbit {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 1.5;
  stroke-dasharray: 4 6;
  stroke-opacity: 0.4;
  transition: stroke-opacity 360ms var(--ease-out);
}

.comb-avatar__button {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 62px;
  height: 62px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: var(--shadow-accent);
  color: var(--color-on-accent);
  font: inherit;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.5px;
  cursor: pointer;
  transform: translate(-50%, -50%);
  transition:
    transform var(--duration-fast) var(--ease-out),
    opacity 420ms var(--ease-out);
}

.comb-avatar__button:hover {
  transform: translate(-50%, -50%) scale(1.05);
}

.comb-avatar__button:active {
  transform: translate(-50%, -50%) scale(0.96);
}

.comb-avatar__button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 3px;
}

.comb-avatar__fact {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  width: 100%;
  height: calc(1.3em * 3);
  margin: 0;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--font-size-sm);
  line-height: 1.3;
  text-align: center;
}

.comb-avatar__fact--hint {
  color: var(--color-text-muted);
}

.comb-avatar--breaking .comb-avatar__orbit {
  stroke-opacity: 0;
}

.comb-avatar--breaking .comb-avatar__button {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.4);
}
</style>
