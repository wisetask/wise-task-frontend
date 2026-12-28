import { computed, ref, type Ref } from "vue";
import { isRightAnswer, NONE_OPTION, type Choice } from "@/entities/graph";

export function useAnswer(choice: Ref<Choice | null>) {
  const picked = ref<string[]>([]);
  const submitted = ref(false);
  const revealed = ref(false);
  const hinted = ref(false);
  const missed = ref(false);

  const answered = computed(() => submitted.value || revealed.value);
  const correct = computed(
    () => choice.value !== null && isRightAnswer(choice.value, picked.value),
  );
  const direct = computed(
    () => choice.value !== null && choice.value.kind !== "options" && !hinted.value,
  );

  function reset() {
    picked.value = [];
    submitted.value = false;
    revealed.value = false;
    hinted.value = false;
    missed.value = false;
  }

  function submit(): boolean {
    if (answered.value || picked.value.length === 0) {
      return false;
    }
    if (direct.value && !correct.value) {
      missed.value = true;
      return false;
    }
    submitted.value = true;
    return true;
  }

  function toggle(id: string) {
    if (picked.value.includes(id)) {
      picked.value = picked.value.filter((item) => item !== id);
    } else if (id === NONE_OPTION.id) {
      picked.value = [id];
    } else {
      picked.value = picked.value.filter((item) => item !== NONE_OPTION.id).concat(id);
    }
  }

  function pick(id: string): boolean {
    if (answered.value || choice.value === null || choice.value.fixed.includes(id)) {
      return false;
    }
    missed.value = false;
    if (choice.value.multiple) {
      toggle(id);
      return false;
    }
    picked.value = [id];
    return submit();
  }

  function hint() {
    hinted.value = true;
    missed.value = false;
    if (choice.value?.multiple !== true) {
      picked.value = [];
      return;
    }
    const known = choice.value.options.map((option) => option.id);
    picked.value = picked.value.filter((id) => known.includes(id));
  }

  function reveal() {
    picked.value = [];
    missed.value = false;
    revealed.value = true;
  }

  return { picked, answered, correct, direct, missed, pick, submit, hint, reveal, reset };
}
