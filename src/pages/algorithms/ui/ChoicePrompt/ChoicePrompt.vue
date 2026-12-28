<script setup lang="ts">
import { computed } from "vue";
import {
  compareNames,
  isRightAnswer,
  nameOf,
  NONE_OPTION,
  type Choice,
  type Graph,
} from "@/entities/graph";
import { UiButton } from "@/shared/ui";
import { answerText, mistakeText } from "../../lib/answerMarks";
import NumberAnswer from "../NumberAnswer/NumberAnswer.vue";

const props = defineProps<{
  graph: Graph;
  choice: Choice;
  picked: string[];
  answered: boolean;
  direct: boolean;
  missed: boolean;
  continueIn: number;
}>();

const emit = defineEmits<{
  pick: [id: string];
  submit: [];
  hint: [];
  reveal: [];
  next: [];
}>();

const tried = computed(() => props.answered && props.picked.length > 0);
const correct = computed(() => isRightAnswer(props.choice, props.picked));
const showsAnswer = computed(() => props.direct && !correct.value);

const instruction = computed(() => {
  if (!props.direct) {
    return props.choice.multiple ? "Отметьте все подходящие варианты и нажмите «Проверить»." : "";
  }
  if (props.choice.kind === "number") {
    return "Посчитайте и введите число.";
  }
  if (props.choice.kind === "edges") {
    return "Нажмите на ребро прямо на графе.";
  }
  return props.choice.multiple
    ? "Отметьте вершины прямо на графе и нажмите «Проверить». Если таких нет — «Никакие»."
    : "Нажмите на вершину прямо на графе.";
});

const pickedNames = computed(() =>
  props.choice.multiple && props.direct
    ? props.picked
        .map((id) => (id === NONE_OPTION.id ? NONE_OPTION.label : nameOf(props.graph, id)))
        .sort(compareNames)
        .join(", ")
    : "",
);

const verdict = computed(() => {
  if (!tried.value) {
    return "Ответ";
  }
  return correct.value ? "Верно" : "Не совсем";
});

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
  return chosen ? "prompt__option--wrong" : "prompt__option--muted";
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
    <p v-if="!answered && instruction !== ''" class="prompt__hint">{{ instruction }}</p>

    <NumberAnswer
      v-if="direct && choice.kind === 'number' && !answered"
      :choice="choice"
      @answer="emit('pick', $event)"
    />
    <div v-else-if="!direct" class="prompt__options" role="group" :aria-label="choice.question">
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
    <p v-if="!answered && pickedNames !== ''" class="prompt__picked">
      Отмечено: <strong>{{ pickedNames }}</strong>
    </p>
    <p v-if="missed" :key="picked.join()" class="prompt__retry" role="alert">
      {{ mistakeText(choice, picked) }}
    </p>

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
        <strong>{{ verdict }}{{ showsAnswer ? ": " + answerText(choice) : "" }}.</strong>
        {{ choice.why }}
      </div>
    </Transition>

    <div v-if="answered || choice.multiple" class="prompt__actions">
      <UiButton v-if="answered" size="sm" variant="primary" @click="emit('next')">Дальше</UiButton>
      <template v-else>
        <UiButton v-if="direct" size="sm" @click="emit('pick', NONE_OPTION.id)">Никакие</UiButton>
        <UiButton
          size="sm"
          variant="primary"
          :disabled="picked.length === 0"
          @click="emit('submit')"
        >
          Проверить
        </UiButton>
      </template>
    </div>
    <div v-if="!answered" class="prompt__help">
      <UiButton v-if="direct" size="sm" variant="ghost" @click="emit('hint')">Подсказка</UiButton>
      <UiButton size="sm" variant="ghost" @click="emit('reveal')">Показать ответ</UiButton>
    </div>
    <span
      v-if="continueIn > 0"
      class="prompt__timer"
      :style="{ animationDuration: continueIn + 'ms' }"
      aria-hidden="true"
    />
  </section>
</template>

<style scoped src="./ChoicePrompt.css"></style>
