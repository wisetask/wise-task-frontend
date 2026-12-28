<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { checkAccess, useUserStore } from "@/entities/user";
import { UiButton } from "@/shared/ui";
import { filtersFromQuery, filtersToQuery, GraphLibraryCatalog } from "@/widgets/graph-library";
import type { LibraryFilters } from "@/widgets/graph-library";

const route = useRoute();
const router = useRouter();
const user = useUserStore();
const canCreate = computed(
  () => checkAccess(user.user, router.resolve({ name: "graph-new" }).meta) === "allow",
);
const filters = computed({
  get: () => filtersFromQuery(route.query),
  set: (value: LibraryFilters) => {
    void router.replace({ path: route.path, query: filtersToQuery(value), hash: route.hash });
  },
});
</script>

<template>
  <main class="graphs-page">
    <header class="graphs-page__header">
      <h1>Библиотека графов</h1>
      <UiButton v-if="canCreate" variant="primary" :to="{ name: 'graph-new' }"
        >Создать граф</UiButton
      >
    </header>
    <GraphLibraryCatalog v-model="filters" :user-id="user.user?.id" :can-create="canCreate" />
  </main>
</template>

<style scoped>
.graphs-page {
  width: min(100%, 76rem);
  margin-inline: auto;
  padding: clamp(var(--space-4), 4vw, var(--space-6));
}

.graphs-page__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

.graphs-page__header h1 {
  margin: 0;
  font-size: clamp(22px, 6vw, 28px);
}
</style>
