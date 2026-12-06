<script setup lang="ts">
import { computed, ref, watch } from "vue";
import JSZip from "jszip";
import {
  decodeLegacyXml,
  solveTaskInWorker,
  taskAstToXml,
  useCombTaskStorage,
  XmlTaskConverter,
  type TaskAst,
} from "@/entities/combinatorics";
import { downloadBlob } from "@/shared/lib/downloadBlob";
import { downloadText } from "@/shared/lib/downloadText";
import { UiButton, UiIcon, UiSegmented, UiTextArea, UiTextField } from "@/shared/ui";

type ConverterTab = "single" | "batch";

const activeTab = ref<ConverterTab>("single");
const tabOptions = [
  { value: "single", label: "Одиночный конвертер и Debug" },
  { value: "batch", label: "Пакетный XML → ZIP" },
];

const storage = useCombTaskStorage();

const xmlText = ref("");
const jsonText = ref("");
const singleError = ref<string | null>(null);
const singleNotice = ref<string | null>(null);

const taskName = ref("");
const taskCategory = ref("");
const taskTagsRaw = ref("");
const taskDesc = ref("");
let isSyncingMeta = false;

interface DebugResult {
  valid: number;
  total: number;
  durationMs: number;
  taskName: string;
}

const debugResult = ref<DebugResult | null>(null);
const debugError = ref<string | null>(null);
const isRunningDebug = ref(false);

const existingCategories = computed(() => {
  const set = new Set<string>();
  for (const t of storage.tasks.value) {
    if (t.metadata.category) set.add(t.metadata.category);
  }
  return Array.from(set);
});

const hasParsedAst = computed(() => {
  if (!jsonText.value.trim()) return false;
  try {
    const obj = JSON.parse(jsonText.value);
    return Boolean(obj && typeof obj === "object" && obj.sourceSet && obj.verifier);
  } catch {
    return false;
  }
});

function syncFieldsFromJson(rawJson: string) {
  if (!rawJson.trim()) return;
  try {
    const parsed = JSON.parse(rawJson) as Partial<TaskAst>;
    if (!parsed.metadata) return;

    isSyncingMeta = true;
    taskName.value = parsed.metadata.name ?? "";
    taskCategory.value = parsed.metadata.category ?? "";
    taskTagsRaw.value = (parsed.metadata.tags ?? []).join(", ");
    taskDesc.value = parsed.metadata.desc ?? "";
  } catch {
    // ignore invalid json during manual typing
  } finally {
    isSyncingMeta = false;
  }
}

function applyMetaToJson() {
  if (isSyncingMeta || !jsonText.value.trim()) return;
  try {
    const parsed = JSON.parse(jsonText.value) as TaskAst;
    if (!parsed.metadata) {
      parsed.metadata = { name: "", desc: "" };
    }

    parsed.metadata.name = taskName.value;
    parsed.metadata.desc = taskDesc.value;

    const cleanCat = taskCategory.value.trim();
    if (cleanCat) {
      parsed.metadata.category = cleanCat;
    } else {
      delete parsed.metadata.category;
    }

    const tags = taskTagsRaw.value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (tags.length > 0) {
      parsed.metadata.tags = tags;
    } else {
      delete parsed.metadata.tags;
    }

    isSyncingMeta = true;
    jsonText.value = JSON.stringify(parsed, null, 2);
  } catch {
    // ignore invalid json
  } finally {
    isSyncingMeta = false;
  }
}

watch(jsonText, (val) => {
  if (!isSyncingMeta) {
    syncFieldsFromJson(val);
  }
});

watch([taskName, taskCategory, taskTagsRaw, taskDesc], () => {
  applyMetaToJson();
});

function clearSingleMessages() {
  singleError.value = null;
  singleNotice.value = null;
}

async function onSingleXmlFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  clearSingleMessages();
  try {
    const buffer = await file.arrayBuffer();
    const decoded = decodeLegacyXml(buffer).replace(
      /encoding=["']windows-1251["']/i,
      'encoding="utf-8"',
    );
    xmlText.value = decoded;
    convertXmlToJson();
  } catch (err) {
    singleError.value = err instanceof Error ? err.message : "Не удалось прочитать XML файл";
  } finally {
    input.value = "";
  }
}

function convertXmlToJson() {
  clearSingleMessages();
  debugResult.value = null;
  debugError.value = null;

  if (!xmlText.value.trim()) {
    singleError.value = "Вставьте XML или загрузите файл слева";
    return;
  }

  try {
    const cleanedXml = xmlText.value.replace(/encoding=["']windows-1251["']/i, 'encoding="utf-8"');
    const converter = new XmlTaskConverter(cleanedXml);
    const ast = converter.convert();

    if (taskCategory.value.trim()) {
      ast.metadata.category = taskCategory.value.trim();
    }

    const formatted = JSON.stringify(ast, null, 2);
    jsonText.value = formatted;
    syncFieldsFromJson(formatted);
    singleNotice.value = "XML успешно сконвертирован в JSON AST";
  } catch (err) {
    singleError.value = err instanceof Error ? err.message : "Ошибка парсинга XML";
  }
}

function convertJsonToXml() {
  clearSingleMessages();

  if (!jsonText.value.trim()) {
    singleError.value = "Вставьте JSON AST справа";
    return;
  }

  try {
    const parsed = JSON.parse(jsonText.value) as TaskAst;
    xmlText.value = taskAstToXml(parsed);
    singleNotice.value = "JSON AST успешно сериализован в XML";
  } catch (err) {
    singleError.value = err instanceof Error ? err.message : "Ошибка сериализации JSON в XML";
  }
}

async function runAstDebug() {
  debugError.value = null;
  debugResult.value = null;

  if (!jsonText.value.trim()) {
    debugError.value = "Поле JSON пустое — нечего запускать";
    return;
  }

  let task: TaskAst;
  try {
    task = JSON.parse(jsonText.value) as TaskAst;
    task = { ...task, id: `debug-${Date.now()}` };
  } catch {
    debugError.value = "Невалидный синтаксис JSON";
    return;
  }

  isRunningDebug.value = true;
  try {
    const { valid, total, durationMs } = await solveTaskInWorker(task);
    debugResult.value = {
      valid,
      total,
      durationMs,
      taskName: task.metadata?.name || "Без названия",
    };
  } catch (err) {
    debugError.value = err instanceof Error ? err.message : "Ошибка выполнения AST";
  } finally {
    isRunningDebug.value = false;
  }
}

async function saveSingleToStorage() {
  clearSingleMessages();
  if (!jsonText.value.trim()) {
    singleError.value = "Сначала получите JSON AST";
    return;
  }

  try {
    const parsed = JSON.parse(jsonText.value) as TaskAst;
    const saved = await storage.add(parsed);
    const formatted = JSON.stringify(saved, null, 2);
    jsonText.value = formatted;
    syncFieldsFromJson(formatted);
    singleNotice.value = `Задача «${saved.metadata.name}» сохранена в IndexedDB`;
  } catch (err) {
    singleError.value = err instanceof Error ? err.message : "Ошибка сохранения в базу";
  }
}

function copyJson() {
  if (!jsonText.value) return;
  navigator.clipboard.writeText(jsonText.value);
  singleNotice.value = "JSON скопирован в буфер обмена";
}

function downloadSingleJson() {
  if (!jsonText.value) return;
  const safeName = (taskName.value.trim() || `task_${Date.now()}`).replace(/[\\/:*?"<>|]+/g, "_");
  downloadText(jsonText.value, `${safeName}.json`, "application/json");
}

function downloadSingleXml() {
  if (!xmlText.value) return;
  const safeName = (taskName.value.trim() || `task_${Date.now()}`).replace(/[\\/:*?"<>|]+/g, "_");
  downloadText(xmlText.value, `${safeName}.xml`, "application/xml");
}

const selectedFiles = ref<File[]>([]);
const batchCategory = ref("");
const batchTagsRaw = ref("старый, автоконвертация");
const isBatchProcessing = ref(false);
const batchError = ref<string | null>(null);
const batchNotice = ref<string | null>(null);

const parsedTags = computed(() =>
  batchTagsRaw.value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean),
);

function onBatchFilesSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.files) {
    selectedFiles.value = Array.from(input.files);
    batchError.value = null;
    batchNotice.value = null;
  }
}

async function parseAllSelectedFiles(): Promise<{ name: string; ast: TaskAst }[]> {
  const result: { name: string; ast: TaskAst }[] = [];
  const tags = parsedTags.value;
  const cat = batchCategory.value.trim();

  for (const file of selectedFiles.value) {
    const buffer = await file.arrayBuffer();
    const xmlStr = decodeLegacyXml(buffer).replace(
      /encoding=["']windows-1251["']/i,
      'encoding="utf-8"',
    );
    const converter = new XmlTaskConverter(xmlStr);
    const taskAst = converter.convert();

    taskAst.id = crypto.randomUUID();
    if (cat) taskAst.metadata.category = cat;
    if (tags.length > 0) taskAst.metadata.tags = tags;
    taskAst.systemInfo = {
      isAutoConverted: true,
      sourceFormat: "legacy-xml",
    };

    result.push({
      name: file.name.replace(/\.xml$/i, ".json"),
      ast: taskAst,
    });
  }
  return result;
}

async function convertAndDownloadZip() {
  if (selectedFiles.value.length === 0) return;

  isBatchProcessing.value = true;
  batchError.value = null;
  batchNotice.value = null;

  try {
    const zip = new JSZip();
    const converted = await parseAllSelectedFiles();

    for (const item of converted) {
      zip.file(item.name, JSON.stringify(item.ast, null, 2));
    }

    const blob = await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
    });

    downloadBlob(blob, `converted_tasks_${Date.now()}.zip`);
    batchNotice.value = `Сконвертировано файлов: ${converted.length}`;
  } catch (err) {
    batchError.value = err instanceof Error ? err.message : "Ошибка пакетной конвертации";
  } finally {
    isBatchProcessing.value = false;
  }
}

async function convertAndSaveAllToDb() {
  if (selectedFiles.value.length === 0) return;

  isBatchProcessing.value = true;
  batchError.value = null;
  batchNotice.value = null;

  try {
    const converted = await parseAllSelectedFiles();
    await storage.addBatch(converted.map((c) => c.ast));
    batchNotice.value = `В IndexedDB добавлено задач: ${converted.length}`;
  } catch (err) {
    batchError.value = err instanceof Error ? err.message : "Ошибка сохранения в базу";
  } finally {
    isBatchProcessing.value = false;
  }
}
</script>

<template>
  <div class="comb-converter-page">
    <main class="comb-converter">
      <header class="comb-converter__head">
        <div class="comb-converter__heading">
          <h1 class="comb-converter__title">Конвертер задач</h1>
          <p class="comb-converter__subtitle">
            Миграция легаси XML ↔ JSON AST, редактирование карточки задачи и проверка верификатора
          </p>
        </div>

        <UiSegmented v-model="activeTab" label="Режим работы конвертера" :options="tabOptions" />
      </header>

      <template v-if="activeTab === 'single'">
        <div
          v-if="singleError"
          class="comb-converter__alert comb-converter__alert--error"
          role="alert"
        >
          {{ singleError }}
        </div>
        <div
          v-if="singleNotice"
          class="comb-converter__alert comb-converter__alert--ok"
          role="status"
        >
          {{ singleNotice }}
        </div>

        <!-- Карточка метаданных задачи -->
        <section v-if="hasParsedAst" class="comb-converter__card">
          <div class="comb-converter__card-head">
            <span class="comb-converter__section-title">
              Карточка задачи (синхронизирована с JSON)
            </span>
            <div v-if="existingCategories.length > 0" class="comb-converter__cat-chips">
              <button
                v-for="cat in existingCategories"
                :key="cat"
                type="button"
                class="comb-converter__chip"
                :class="{ 'comb-converter__chip--active': taskCategory === cat }"
                @click="taskCategory = cat"
              >
                {{ cat }}
              </button>
            </div>
          </div>

          <div class="comb-converter__meta-row">
            <UiTextField
              v-model="taskName"
              label="Название задачи"
              placeholder="Например: Задача 5-1. Три бубны..."
            />
            <UiTextField
              v-model="taskCategory"
              label="Категория"
              placeholder="Сочетания, Перестановки, Карты..."
            />
            <UiTextField
              v-model="taskTagsRaw"
              label="Теги (через запятую)"
              placeholder="колода, 36 карт"
            />
          </div>

          <UiTextArea
            v-model="taskDesc"
            label="Условие задачи"
            :rows="3"
            placeholder="Текст условия, который увидит студент..."
          />
        </section>

        <!-- Двухпанельный редактор XML <-> JSON -->
        <section class="comb-converter__grid">
          <div class="comb-converter__card">
            <div class="comb-converter__card-head">
              <span class="comb-converter__section-title">Legacy XML</span>
              <div class="comb-converter__pane-actions">
                <label class="comb-converter__file-btn">
                  <UiIcon name="library" :size="14" />
                  <span>Загрузить .xml</span>
                  <input type="file" accept=".xml" hidden @change="onSingleXmlFile" />
                </label>
                <UiButton size="sm" :disabled="!xmlText" @click="downloadSingleXml">
                  Скачать .xml
                </UiButton>
              </div>
            </div>

            <UiTextArea
              v-model="xmlText"
              label="Содержимое Legacy XML"
              :rows="15"
              class="comb-converter__editor"
              placeholder="Вставьте содержимое старого .xml файла задачи..."
            />
          </div>

          <div class="comb-converter__controls">
            <UiButton variant="primary" @click="convertXmlToJson">
              <span>XML → JSON</span>
            </UiButton>
            <UiButton @click="convertJsonToXml">
              <span>JSON → XML</span>
            </UiButton>
          </div>

          <div class="comb-converter__card">
            <div class="comb-converter__card-head">
              <span class="comb-converter__section-title">JSON AST</span>
              <div class="comb-converter__pane-actions">
                <UiButton size="sm" :disabled="!jsonText" @click="copyJson">
                  <UiIcon name="copy" :size="14" />
                  <span>Копировать</span>
                </UiButton>
                <UiButton size="sm" :disabled="!jsonText" @click="downloadSingleJson">
                  Скачать .json
                </UiButton>
                <UiButton
                  size="sm"
                  variant="primary"
                  :disabled="!hasParsedAst"
                  @click="saveSingleToStorage"
                >
                  <UiIcon name="check" :size="14" />
                  <span>В базу задач</span>
                </UiButton>
              </div>
            </div>

            <UiTextArea
              v-model="jsonText"
              label="Содержимое JSON AST"
              :rows="15"
              class="comb-converter__editor"
              placeholder='{"id": "...", "sourceSet": ..., "verifier": ...}'
            />
          </div>
        </section>

        <!-- Debug раннер -->
        <section class="comb-converter__card">
          <div class="comb-converter__debug-head">
            <div>
              <h2 class="comb-converter__debug-title">Проверка ответа верификатора (Debug)</h2>
              <p class="comb-converter__debug-desc">
                Прогоняет текущий JSON AST в фоне и показывает число подходящих наборов для сверки с
                десктопом
              </p>
            </div>

            <UiButton
              variant="primary"
              :disabled="!hasParsedAst || isRunningDebug"
              @click="runAstDebug"
            >
              <span v-if="isRunningDebug" class="comb-converter__spinner" aria-hidden="true" />
              <span>{{ isRunningDebug ? "Вычисляем..." : "Запустить JSON AST" }}</span>
            </UiButton>
          </div>

          <div v-if="debugError" class="comb-converter__alert comb-converter__alert--error">
            {{ debugError }}
          </div>

          <div v-if="debugResult" class="comb-converter__debug-output">
            <div class="comb-converter__stat">
              <span class="comb-converter__stat-label">Задача</span>
              <strong class="comb-converter__stat-val">{{ debugResult.taskName }}</strong>
            </div>
            <div class="comb-converter__stat comb-converter__stat--accent">
              <span class="comb-converter__stat-label">Ответ (подходящих)</span>
              <strong class="comb-converter__stat-answer">
                {{ debugResult.valid.toLocaleString("ru-RU") }}
              </strong>
            </div>
            <div class="comb-converter__stat">
              <span class="comb-converter__stat-label">Всего в sourceSet</span>
              <strong class="comb-converter__stat-val">
                {{ debugResult.total.toLocaleString("ru-RU") }}
              </strong>
            </div>
            <div class="comb-converter__stat">
              <span class="comb-converter__stat-label">Время перебора</span>
              <strong class="comb-converter__stat-val">{{ debugResult.durationMs }} мс</strong>
            </div>
          </div>
        </section>
      </template>

      <!-- Пакетный режим -->
      <section v-else class="comb-converter__card comb-converter__batch-card">
        <div class="comb-converter__field">
          <label class="comb-converter__label" for="batch-xml-files">Выбрать XML-файлы</label>
          <input
            id="batch-xml-files"
            type="file"
            accept=".xml"
            multiple
            class="comb-converter__file-input"
            @change="onBatchFilesSelected"
          />
          <span v-if="selectedFiles.length > 0" class="comb-converter__hint">
            Выбрано файлов: {{ selectedFiles.length }}
          </span>
        </div>

        <UiTextField
          v-model="batchCategory"
          label="Категория для всех файлов"
          placeholder="например, Карты или Перестановки"
        />

        <UiTextField
          v-model="batchTagsRaw"
          label="Теги (через запятую)"
          placeholder="старый, миграция, 9 класс"
        />

        <div v-if="batchError" class="comb-converter__alert comb-converter__alert--error">
          {{ batchError }}
        </div>
        <div v-if="batchNotice" class="comb-converter__alert comb-converter__alert--ok">
          {{ batchNotice }}
        </div>

        <div class="comb-converter__batch-actions">
          <UiButton
            variant="primary"
            :disabled="selectedFiles.length === 0 || isBatchProcessing"
            @click="convertAndDownloadZip"
          >
            {{
              isBatchProcessing
                ? "Обработка..."
                : `Сконвертировать и скачать ZIP (${selectedFiles.length})`
            }}
          </UiButton>

          <UiButton
            :disabled="selectedFiles.length === 0 || isBatchProcessing"
            @click="convertAndSaveAllToDb"
          >
            Сохранить все в IndexedDB
          </UiButton>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.comb-converter-page {
  width: 100%;
  min-height: 100%;
  background: var(--color-page);
  color: var(--color-text);
}

.comb-converter {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 1360px;
  margin: 0 auto;
  padding: var(--space-5);
}

.comb-converter__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}

.comb-converter__heading {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.comb-converter__title {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
}

.comb-converter__subtitle {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.comb-converter__alert {
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.comb-converter__alert--error {
  border-color: var(--color-danger);
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
  color: var(--color-danger);
}

.comb-converter__alert--ok {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
  color: var(--color-accent);
}

.comb-converter__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.comb-converter__card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  user-select: none;
}

.comb-converter__section-title {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.comb-converter__cat-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.comb-converter__chip {
  padding: 3px 10px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-page);
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.comb-converter__chip:hover {
  border-color: var(--color-accent);
  color: var(--color-text);
}

.comb-converter__chip--active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-on-accent);
}

.comb-converter__meta-row {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr;
  gap: var(--space-3);
}

.comb-converter__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: var(--space-3);
  align-items: stretch;
}

.comb-converter__pane-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.comb-converter__file-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: var(--control-height-sm);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}

.comb-converter__file-btn:hover {
  border-color: var(--color-accent);
  background: var(--color-surface-hover);
}

.comb-converter__editor :deep(textarea) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
}

.comb-converter__controls {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--space-2);
}

.comb-converter__debug-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.comb-converter__debug-title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 800;
}

.comb-converter__debug-desc {
  margin: 4px 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.comb-converter__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: comb-spin 650ms linear infinite;
}

@keyframes comb-spin {
  to {
    transform: rotate(360deg);
  }
}

.comb-converter__debug-output {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: var(--space-3);
}

.comb-converter__stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
}

.comb-converter__stat--accent {
  border-color: var(--color-accent);
  background: var(--color-accent-muted);
}

.comb-converter__stat-label {
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 600;
}

.comb-converter__stat-val {
  font-size: var(--font-size-md);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.comb-converter__stat-answer {
  color: var(--color-accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 22px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.comb-converter__batch-card {
  max-width: 580px;
}

.comb-converter__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.comb-converter__label {
  font-size: var(--font-size-sm);
  font-weight: 700;
  user-select: none;
}

.comb-converter__file-input {
  padding: var(--space-3);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-page);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.comb-converter__hint {
  color: var(--color-text-muted);
  font-size: 12px;
}

.comb-converter__batch-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

@media (max-width: 960px) {
  .comb-converter__meta-row {
    grid-template-columns: 1fr;
  }

  .comb-converter__grid {
    grid-template-columns: 1fr;
  }

  .comb-converter__controls {
    flex-direction: row;
  }
}

@media (max-width: 768px) {
  .comb-converter {
    padding: 64px var(--space-3) var(--space-4);
  }
}
</style>
