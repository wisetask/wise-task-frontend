<script setup lang="ts">
import { UiIcon } from "@/shared/ui";
</script>

<template>
  <div class="comb-empty">
    <div class="comb-empty__icon">
      <UiIcon name="mousePointerClick" :size="28" />
    </div>
    <h3 class="comb-empty__title">Выберите задачу</h3>
    <p class="comb-empty__desc">
      Откройте любую задачу из каталога слева, чтобы увидеть условие и ввести решение
    </p>
  </div>
</template>

<style scoped>
.comb-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: var(--space-5);
  text-align: center;
  user-select: none;
}

.comb-empty__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  margin-bottom: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text-muted);
}

.comb-empty__title {
  margin: 0 0 6px;
  font-size: var(--font-size-md);
  font-weight: 700;
}

.comb-empty__desc {
  max-width: 280px;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  line-height: 1.5;
}
</style>
