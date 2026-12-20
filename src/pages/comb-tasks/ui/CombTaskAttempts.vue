<script setup lang="ts">
import { ref } from "vue";
import { UiIcon } from "@/shared/ui";

export interface AttemptItem {
  id: number;
  time: string;
  formula: string;
  computedValue: number | string;
  isCorrect: boolean;
  totalSpace: number;
  durationMs: number;
}

const props = defineProps<{
  attempts: AttemptItem[];
  isComputing: boolean;
}>();

const emit = defineEmits<{
  reuse: [formula: string];
  clear: [];
}>();

const copied = ref(false);

function copyProtocol() {
  if (props.attempts.length === 0) return;
  const text = props.attempts
    .map(
      (a) => `[${a.time}] ${a.formula} = ${a.computedValue} -> ${a.isCorrect ? "ВЕРНО" : "ОШИБКА"}`,
    )
    .join("\n");

  navigator.clipboard.writeText(text).then(() => {
    copied.value = true;
    window.setTimeout(() => {
      copied.value = false;
    }, 1800);
  });
}
</script>

<template>
  <section class="protocol-card" aria-label="Протокол проверки">
    <div
      v-if="isComputing"
      class="protocol-card__banner protocol-card__banner--loading"
      role="status"
    >
      <span class="protocol-card__pulse" aria-hidden="true" />
      <span>Вычисляем пространство комбинаций в фоне...</span>
    </div>

    <div
      v-else-if="attempts.length > 0"
      class="protocol-card__banner"
      :class="attempts[0].isCorrect ? 'protocol-card__banner--ok' : 'protocol-card__banner--fail'"
      role="status"
    >
      <div class="protocol-card__banner-icon">
        <UiIcon :name="attempts[0].isCorrect ? 'check' : 'close'" :size="16" />
      </div>
      <div class="protocol-card__banner-body">
        <strong class="protocol-card__banner-title">
          {{ attempts[0].isCorrect ? "Верно! Задача решена" : "Неверный ответ" }}
        </strong>
        <span class="protocol-card__banner-sub">
          Значение:
          <b>{{
            typeof attempts[0].computedValue === "number"
              ? attempts[0].computedValue.toLocaleString("ru-RU")
              : attempts[0].computedValue
          }}</b>
          <template v-if="attempts[0].isCorrect">
            · проверено за {{ attempts[0].durationMs }} мс
          </template>
        </span>
      </div>
    </div>

    <!-- Терминальный блок протокола -->
    <div class="protocol-term">
      <div class="protocol-term__head">
        <div class="protocol-term__title">
          <UiIcon name="terminal" :size="14" />
          <span>Протокол</span>
          <span class="protocol-term__badge">{{ attempts.length }}</span>
        </div>

        <div class="protocol-term__actions">
          <button
            type="button"
            class="protocol-term__btn"
            :disabled="attempts.length === 0"
            :title="copied ? 'Скопировано' : 'Скопировать протокол'"
            @click="copyProtocol"
          >
            <UiIcon :name="copied ? 'check' : 'copy'" :size="14" />
          </button>

          <button
            v-if="attempts.length > 0"
            type="button"
            class="protocol-term__btn protocol-term__btn--danger"
            title="Очистить протокол"
            @click="emit('clear')"
          >
            <UiIcon name="close" :size="14" />
          </button>
        </div>
      </div>

      <div class="protocol-term__body">
        <div class="protocol-term__scroll">
          <button
            v-for="item in attempts"
            :key="item.id"
            type="button"
            class="protocol-term__line"
            title="Нажмите, чтобы подставить формулу в поле ввода"
            @click="emit('reuse', item.formula)"
          >
            <span class="protocol-term__time">[{{ item.time }}]</span>
            <span class="protocol-term__formula">{{ item.formula }}</span>
            <span class="protocol-term__eq"
              >=
              {{
                typeof item.computedValue === "number"
                  ? item.computedValue.toLocaleString("ru-RU")
                  : item.computedValue
              }}
            </span>
            <span
              class="protocol-term__status"
              :class="item.isCorrect ? 'protocol-term__status--ok' : 'protocol-term__status--fail'"
            >
              {{ item.isCorrect ? "OK" : "ERR" }}
            </span>
          </button>

          <p v-if="attempts.length === 0" class="protocol-term__empty">
            Журнал пуст. Введите формулу слева и нажмите «Проверить».
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.protocol-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  height: 100%;
  min-height: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.protocol-card__banner {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.protocol-card__banner--loading {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.protocol-card__banner--ok {
  border-color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 14%, transparent);
}

.protocol-card__banner--fail {
  border-color: var(--color-danger);
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
}

.protocol-card__banner-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
}

.protocol-card__banner--ok .protocol-card__banner-icon {
  background: var(--color-success);
  color: #ffffff;
}

.protocol-card__banner--fail .protocol-card__banner-icon {
  background: var(--color-danger);
  color: #ffffff;
}

.protocol-card__banner-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.protocol-card__banner-title {
  font-size: var(--font-size-sm);
  font-weight: 800;
}

.protocol-card__banner-sub {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.protocol-card__pulse {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--color-accent);
  animation: comb-pulse 900ms ease-in-out infinite;
}

@keyframes comb-pulse {
  0%,
  100% {
    opacity: 0.35;
    transform: scale(0.85);
  }
  50% {
    opacity: 1;
    transform: scale(1.2);
  }
}

.protocol-term {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 120px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  overflow: hidden;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
}

.protocol-term__head {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  height: 34px;
  padding: 0 var(--space-3);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface-muted);
  user-select: none;
}

.protocol-term__title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.protocol-term__badge {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-page);
  font-size: 10px;
}

.protocol-term__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.protocol-term__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
}

.protocol-term__btn:hover:not(:disabled) {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.protocol-term__btn--danger:hover:not(:disabled) {
  color: var(--color-danger);
}

.protocol-term__btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.protocol-term__body {
  position: relative;
  flex: 1;
  min-height: 0;
}

.protocol-term__scroll {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-2);
  overflow-y: auto;
  overflow-x: hidden;
  overflow-y: auto;
}

.protocol-term__line {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 5px 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.protocol-term__line:hover {
  border-color: var(--color-border);
  background: var(--color-surface);
}

.protocol-term__time {
  flex-shrink: 0;
  color: var(--color-text-muted);
  opacity: 0.65;
}

.protocol-term__formula {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.protocol-term__eq {
  flex-shrink: 1;
  min-width: 0;
  max-width: 45%;
  overflow: hidden;
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.protocol-term__status {
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 800;
}

.protocol-term__status--ok {
  background: color-mix(in srgb, var(--color-success) 18%, transparent);
  color: var(--color-success);
}

.protocol-term__status--fail {
  background: color-mix(in srgb, var(--color-danger) 18%, transparent);
  color: var(--color-danger);
}

.protocol-term__empty {
  margin: 0;
  padding: var(--space-2);
  color: var(--color-text-muted);
  font-style: italic;
}

@media (max-width: 960px) {
  .protocol-term__scroll {
    position: static;
    max-height: 220px;
  }
}
</style>
