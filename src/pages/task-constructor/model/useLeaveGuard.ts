import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { onBeforeRouteLeave, useRouter, type RouteLocationNormalized } from "vue-router";
import { useUserStore } from "@/entities/user";
import { draftSnapshot, type EditableTask } from "./editDraft";
import type { TaskDraft } from "./taskDraft";

export function useLeaveGuard(
  draft: Ref<TaskDraft>,
  editTask: EditableTask | null,
  onAsk: () => void,
) {
  const router = useRouter();
  const userStore = useUserStore();
  const leaveTarget = ref<RouteLocationNormalized | null>(null);
  let savedSnapshot = editTask === null ? null : draftSnapshot(editTask.draft);
  let isLeaving = false;
  let focusBefore: HTMLElement | null = null;

  function mustAsk(): boolean {
    return !isLeaving && savedSnapshot !== null && savedSnapshot !== draftSnapshot(draft.value);
  }

  function markSaved(snapshot: string) {
    savedSnapshot = snapshot;
  }

  function ask(to: RouteLocationNormalized) {
    if (document.activeElement instanceof HTMLElement) {
      focusBefore = document.activeElement;
    }
    onAsk();
    leaveTarget.value = to;
  }

  async function leave() {
    const target = leaveTarget.value;
    if (target === null) {
      return;
    }
    leaveTarget.value = null;
    isLeaving = true;
    const failure = await router.push(target.fullPath);
    if (failure) {
      isLeaving = false;
    }
  }

  function stay() {
    leaveTarget.value = null;
    if (focusBefore !== null && focusBefore.isConnected) {
      focusBefore.focus();
    }
    focusBefore = null;
  }

  function onBeforeUnload(event: BeforeUnloadEvent) {
    if (mustAsk()) {
      event.preventDefault();
    }
  }

  if (editTask !== null) {
    onBeforeRouteLeave((to) => {
      if (userStore.user === null || !mustAsk()) {
        return true;
      }
      ask(to);
      return false;
    });
  }

  onMounted(() => {
    window.addEventListener("beforeunload", onBeforeUnload);
  });

  onBeforeUnmount(() => {
    window.removeEventListener("beforeunload", onBeforeUnload);
  });

  return { leaveTarget, markSaved, leave, stay };
}
