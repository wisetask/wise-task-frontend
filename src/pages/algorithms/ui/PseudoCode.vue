<script setup lang="ts">
defineProps<{ lines: string[]; active: number }>();

function indentOf(line: string): number {
  let spaces = 0;
  while (spaces < line.length && line[spaces] === " ") {
    spaces = spaces + 1;
  }
  return spaces / 2;
}
</script>

<template>
  <section class="code" aria-labelledby="algorithm-code-title">
    <h3 id="algorithm-code-title" class="code__title">Псевдокод</h3>
    <ol class="code__lines">
      <li
        v-for="(line, position) in lines"
        :key="position"
        class="code__line"
        :class="{ 'code__line--active': position === active }"
        :aria-current="position === active ? 'step' : undefined"
      >
        <span class="code__number" aria-hidden="true">{{ position + 1 }}</span>
        <span class="code__text" :style="{ paddingLeft: indentOf(line) * 16 + 'px' }">
          {{ line.trim() }}
        </span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.code {
  display: grid;
  gap: var(--space-2);
}

.code__title {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.code__lines {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: ui-monospace, "SFMono-Regular", Consolas, monospace;
  font-size: 13px;
  line-height: 1.45;
}

.code__line {
  display: flex;
  gap: var(--space-2);
  padding: 4px var(--space-2);
  border-radius: 6px;
  color: var(--color-text-muted);
  box-shadow: inset 0 0 0 transparent;
  transition:
    background-color 260ms var(--ease-out),
    color 260ms var(--ease-out),
    box-shadow 260ms var(--ease-out);
}

.code__line--active {
  background: var(--color-accent-muted);
  color: var(--color-text);
  font-weight: 600;
  box-shadow: inset 3px 0 0 var(--color-accent);
  animation: code-blink 420ms var(--ease-out);
}

.code__number {
  flex: none;
  width: 1.4em;
  font-size: 11px;
  opacity: 0.55;
  text-align: right;
  line-height: 19px;
}

.code__text {
  min-width: 0;
}

@keyframes code-blink {
  from {
    background: color-mix(in srgb, var(--color-accent) 30%, transparent);
  }
}
</style>
