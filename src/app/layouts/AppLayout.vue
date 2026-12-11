<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterView, useRoute, useRouter, type RouteLocationNormalizedLoaded } from "vue-router";
import { useUserStore } from "@/entities/user";
import { detectDomainFromPath, type DomainId } from "@/shared/config/domains";
import { AppHeader, AppSidebar, navLayoutMode } from "@/widgets/app-header";
import type { Role } from "@/shared/api";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    roles?: Role[];
    domain?: DomainId;
    samePage?: boolean;
    layoutKey?: string;
  }
}

const PROGRESS_HIDE = 450;

const userStore = useUserStore();
const route = useRoute();
const router = useRouter();
const progress = ref("");
const progressKey = ref(0);
let progressTimer = 0;

const activeDomain = computed(() => detectDomainFromPath(route.path));

watch(
  () => activeDomain.value.id,
  (domainId) => {
    document.documentElement.dataset.domain = domainId;
  },
  { immediate: true },
);

function pageKey(r: RouteLocationNormalizedLoaded): string {
  if (r.meta.layoutKey) {
    return r.meta.layoutKey;
  }
  if (r.meta.samePage === true) {
    return String(r.name);
  }
  return r.path;
}

async function onSignOut() {
  await userStore.logOut();
  router.push({ name: "sign-in" });
}

const stopBefore = router.beforeEach((to, from) => {
  if (to.path !== from.path) {
    window.clearTimeout(progressTimer);
    progressKey.value = progressKey.value + 1;
    progress.value = "run";
  }
  return true;
});

const stopAfter = router.afterEach(() => {
  if (progress.value !== "run") {
    return;
  }
  progress.value = "done";
  progressTimer = window.setTimeout(() => {
    progress.value = "";
  }, PROGRESS_HIDE);
});

onBeforeUnmount(() => {
  stopBefore();
  stopAfter();
  window.clearTimeout(progressTimer);
});
</script>

<template>
  <div class="app-layout" :class="`app-layout--${navLayoutMode}`">
    <AppSidebar v-if="navLayoutMode === 'sidebar'" :user="userStore.user" @sign-out="onSignOut" />
    <AppHeader v-else :user="userStore.user" @sign-out="onSignOut" />

    <!-- Не <main>: на самих страницах он уже есть -->
    <div class="app-layout__page">
      <span
        v-if="progress !== ''"
        :key="progressKey"
        class="app-layout__progress"
        :class="'app-layout__progress--' + progress"
        aria-hidden="true"
      />

      <RouterView v-slot="{ Component, route: currentRoute }">
        <Transition name="app-page" mode="out-in">
          <component :is="Component" :key="pageKey(currentRoute)" />
        </Transition>
      </RouterView>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  position: relative;
  display: flex;
  height: 100%;
}

.app-layout--topbar {
  flex-direction: column;
}

.app-layout--sidebar {
  flex-direction: row;
  --header-height: 0px;
}

.app-layout__page {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

.app-layout__progress {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 11;
  width: 0;
  height: 2px;
  border-radius: 0 2px 2px 0;
  background: linear-gradient(
    90deg,
    var(--color-accent),
    var(--color-accent-secondary, var(--color-accent-hover))
  );
  box-shadow: 0 0 8px var(--color-accent);
  pointer-events: none;
}

.app-layout__progress--run {
  animation: app-progress-run 900ms var(--ease-out) forwards;
}

.app-layout__progress--done {
  width: 100%;
  opacity: 0;
  transition:
    width 200ms var(--ease-out),
    opacity 250ms ease-out 200ms;
}

.app-page-enter-active {
  transition:
    opacity 280ms var(--ease-out),
    transform 380ms var(--ease-spring);
}

.app-page-leave-active {
  transition:
    opacity 140ms var(--ease-out),
    transform 140ms var(--ease-out);
}

.app-page-enter-from {
  opacity: 0;
  transform: translateY(18px);
}

.app-page-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@keyframes app-progress-run {
  from {
    width: 0;
  }
  to {
    width: 75%;
  }
}
</style>
