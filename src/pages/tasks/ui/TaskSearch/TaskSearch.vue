<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { isTyping } from "../../model/isTyping";
import { useTypedPlaceholder } from "../../model/useTypedPlaceholder";

const props = defineProps<{
  loading: boolean;
  stuck: boolean;
  examples: string[];
  nameOnly: boolean;
}>();
const emit = defineEmits<{ search: []; clearName: []; clearCategory: [] }>();
const name = defineModel<string>("name", { required: true });
const category = defineModel<string>("category", { required: true });

const nameInput = ref<HTMLInputElement | null>(null);
const nameFocused = ref(false);
const placeholder = useTypedPlaceholder(name, nameFocused, () => props.examples);

function onKeydown(event: KeyboardEvent) {
  const input = nameInput.value;
  if (input === null) {
    return;
  }
  if (event.key === "/" && !isTyping(event.target) && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    input.focus();
    return;
  }
  if (event.key === "Escape" && event.target === input) {
    if (name.value !== "") {
      emit("clearName");
    } else {
      input.blur();
    }
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <form
    class="task-search"
    :class="{ 'task-search--stuck': stuck }"
    role="search"
    @submit.prevent="emit('search')"
  >
    <label class="task-search__field task-search__field--main">
      <svg
        class="task-search__icon"
        :class="{ 'task-search__icon--busy': loading }"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16 L20.5 20.5" />
      </svg>
      <input
        ref="nameInput"
        v-model="name"
        class="task-search__input"
        type="search"
        :placeholder="placeholder"
        aria-label="Название задачи"
        autocomplete="off"
        @focus="nameFocused = true"
        @blur="nameFocused = false"
      />
      <kbd v-if="name === '' && !nameFocused" class="task-search__kbd" title="Нажмите / для поиска">
        /
      </kbd>
      <Transition name="pop">
        <button
          v-if="name !== ''"
          type="button"
          class="task-search__clear"
          aria-label="Очистить название"
          @click="emit('clearName')"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4 L12 12 M12 4 L4 12" />
          </svg>
        </button>
      </Transition>
    </label>
    <label v-if="!nameOnly" class="task-search__field task-search__field--category">
      <svg class="task-search__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 4 H11 L20 13 L13 20 L4 11 Z" />
        <circle cx="8" cy="8" r="1.5" />
      </svg>
      <input
        v-model="category"
        class="task-search__input"
        type="search"
        placeholder="Категория"
        aria-label="Категория"
        autocomplete="off"
      />
      <Transition name="pop">
        <button
          v-if="category !== ''"
          type="button"
          class="task-search__clear"
          aria-label="Очистить категорию"
          @click="emit('clearCategory')"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4 L12 12 M12 4 L4 12" />
          </svg>
        </button>
      </Transition>
    </label>
    <span v-if="loading" class="task-search__progress" aria-hidden="true" />
  </form>
</template>

<style scoped src="../pop.css"></style>
<style scoped src="./TaskSearch.css"></style>
