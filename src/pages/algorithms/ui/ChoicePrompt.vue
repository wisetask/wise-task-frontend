<script setup lang="ts">
import { computed } from "vue";
import { isRightAnswer, type Choice } from "@/entities/graph";

const props = defineProps<{
  choice: Choice;
  picked: string[];
  answered: boolean;
  continueIn: number;
}>();

const emit = defineEmits<{ pick: [id: string]; submit: []; reveal: []; next: [] }>();

const tried = computed(() => props.answered && props.picked.length > 0);
const correct = computed(() => isRightAnswer(props.choice, props.picked));

function optionClass(id: string): string {
  const chosen = props.picked.includes(id);
  const right = props.choice.answers.includes(id);
  if (!props.answered) {
    return chosen ? "prompt__option--chosen" : "";
  }
  if (right && chosen) {
    return "prompt__option--answer";
  }
  if (right) {
    return "prompt__option--missed";
  }
  if (chosen) {
    return "prompt__option--wrong";
  }
  return "prompt__option--muted";
}

function verdict(): string {
  if (!tried.value) {
    return "Ответ";
  }
  if (correct.value) {
    return "Верно";
  }
  return "Не совсем";
}
</script>

<template>
  <section
    class="prompt"
    :class="{ 'prompt--answered': answered }"
    aria-labelledby="prompt-question"
  >
    <p class="prompt__badge">Ваш ход</p>
    <h3 id="prompt-question" class="prompt__question">{{ choice.question }}</h3>
    <p v-if="choice.multiple && !answered" class="prompt__hint">
      Отметьте все подходящие варианты и нажмите «Проверить».
    </p>
    <div class="prompt__options" role="group" :aria-label="choice.question">
      <button
        v-for="(option, position) in choice.options"
        :key="option.id"
        type="button"
        class="prompt__option"
        :class="optionClass(option.id)"
        :style="{ '--option-order': position }"
        :disabled="answered"
        :aria-pressed="choice.multiple ? picked.includes(option.id) : undefined"
        @click="emit('pick', option.id)"
      >
        {{ option.label }}
      </button>
    </div>
    <Transition name="prompt-feedback">
      <div
        v-if="answered"
        class="prompt__feedback"
        :class="{
          'prompt__feedback--right': tried && correct,
          'prompt__feedback--wrong': tried && !correct,
        }"
        role="status"
      >
        <strong>{{ verdict() }}.</strong>
        {{ choice.why }}
      </div>
    </Transition>
    <div class="prompt__actions">
      <button v-if="!answered" type="button" class="prompt__reveal" @click="emit('reveal')">
        Показать ответ
      </button>
      <button
        v-if="!answered && choice.multiple"
        type="button"
        class="prompt__next"
        :disabled="picked.length === 0"
        @click="emit('submit')"
      >
        Проверить
      </button>
      <button v-else type="button" class="prompt__next" @click="emit('next')">Дальше</button>
    </div>
    <span
      v-if="continueIn > 0"
      class="prompt__timer"
      :style="{ animationDuration: continueIn + 'ms' }"
      aria-hidden="true"
    />
  </section>
</template>

<style scoped>
.prompt {
  position: relative;
  overflow: hidden;
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--color-accent) 6%, var(--color-surface));
  animation: prompt-in 320ms var(--ease-spring);
}

.prompt__badge {
  justify-self: start;
  margin: 0;
  padding: 2px var(--space-2);
  border-radius: 999px;
  background: var(--color-accent);
  color: var(--color-on-accent, #fff);
  font-size: 12px;
  font-weight: 700;
  -webkit-user-select: none;
  user-select: none;
}

.prompt__question {
  margin: 0;
  font-size: var(--font-size-md);
}

.prompt__options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.prompt__option {
  min-width: 44px;
  height: 40px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  animation: prompt-option 260ms var(--ease-out) backwards;
  animation-delay: calc(var(--option-order) * 50ms);
  transition:
    border-color 200ms var(--ease-out),
    background-color 200ms var(--ease-out),
    transform 160ms var(--ease-out),
    opacity 200ms var(--ease-out);
}

.prompt__option:hover:not(:disabled) {
  border-color: var(--color-accent);
  transform: translateY(-2px);
}

.prompt__option:focus-visible,
.prompt__reveal:focus-visible,
.prompt__next:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.prompt__option:disabled {
  cursor: default;
}

.prompt__option--answer {
  border-color: var(--graph-green-stroke);
  background: var(--graph-green-fill);
  animation: prompt-pop 360ms var(--ease-spring);
}

.prompt__option--wrong {
  border-color: var(--graph-red-stroke);
  background: var(--graph-red-fill);
}

.prompt__option--muted {
  opacity: 0.5;
}

.prompt__feedback {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  font-size: var(--font-size-sm);
  line-height: 1.5;
}

.prompt__feedback--right {
  background: var(--graph-green-fill);
}

.prompt__feedback--wrong {
  background: var(--graph-red-fill);
}

.prompt__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
}

.prompt__hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.prompt__option--chosen {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  box-shadow: inset 0 0 0 1px var(--color-accent);
}

.prompt__option--missed {
  border-style: dashed;
  border-color: var(--graph-green-stroke);
}

.prompt__next:disabled {
  opacity: 0.45;
  cursor: default;
}

.prompt__reveal {
  padding: 0;
  border: none;
  background: none;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-sm);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.prompt__next {
  height: var(--control-height-sm);
  padding: 0 var(--space-4);
  border: none;
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-on-accent, #fff);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.prompt__timer {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 3px;
  background: var(--color-accent);
  transform-origin: left;
  animation: prompt-timer linear forwards;
}

@keyframes prompt-timer {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

.prompt-feedback-enter-active {
  transition:
    opacity 240ms var(--ease-out),
    transform 240ms var(--ease-out);
}

.prompt-feedback-enter-from {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes prompt-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
}

@keyframes prompt-option {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

@keyframes prompt-pop {
  40% {
    transform: scale(1.08);
  }
}
</style>
