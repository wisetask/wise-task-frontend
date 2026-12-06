import { computed, ref, watch } from "vue";
import {
  solveTaskInWorker,
  useCombTaskStorage,
  type AstNode,
  type SetNode,
  type TaskAst,
} from "@/entities/combinatorics";
import { downloadText } from "@/shared/lib/downloadText";
import { createEmptyCombTask, type SelectedTarget } from "./astFactories";

export type CombConstructorTab = "main" | "model" | "student";

export interface RunnerStats {
  valid: number;
  total: number;
  durationMs: number;
}

export function useCombConstructor() {
  const storage = useCombTaskStorage();

  const activeTab = ref<CombConstructorTab>("main");
  const task = ref<TaskAst>(createEmptyCombTask());
  const tagsRaw = ref("");

  const selectedTarget = ref<SelectedTarget>({ kind: "set", path: [] });

  const modelPaneMode = ref<"tree" | "json">("tree");
  const fullJsonText = ref(JSON.stringify(task.value, null, 2));
  const fullJsonError = ref<string | null>(null);
  let isInternalSync = false;

  const alertError = ref<string | null>(null);
  const alertSuccess = ref<string | null>(null);

  const isRunning = ref(false);
  const runnerStats = ref<RunnerStats | null>(null);
  const runnerError = ref<string | null>(null);

  const existingCategories = computed(() => {
    const set = new Set<string>();
    for (const item of storage.tasks.value) {
      if (item.metadata.category) set.add(item.metadata.category);
    }
    return Array.from(set);
  });

  const isExistingInDb = computed(() => Boolean(storage.getById(task.value.id)));

  const readinessItems = computed(() => [
    {
      id: "name",
      text: task.value.metadata.name.trim() ? "Название заполнено" : "Укажите название задачи",
      isDone: Boolean(task.value.metadata.name.trim()),
      tab: "main" as CombConstructorTab,
    },
    {
      id: "category",
      text: task.value.metadata.category?.trim()
        ? `Категория: ${task.value.metadata.category.trim()}`
        : "Выберите или введите категорию",
      isDone: Boolean(task.value.metadata.category?.trim()),
      tab: "main" as CombConstructorTab,
    },
    {
      id: "desc",
      text: task.value.metadata.desc.trim() ? "Условие сформулировано" : "Напишите условие задачи",
      isDone: Boolean(task.value.metadata.desc.trim()),
      tab: "main" as CombConstructorTab,
    },
    {
      id: "model",
      text: runnerStats.value
        ? `Верификатор проверен (ответ: ${runnerStats.value.valid})`
        : "Настройте и проверьте модель перебором",
      isDone: runnerStats.value !== null && !fullJsonError.value,
      tab: "model" as CombConstructorTab,
    },
  ]);

  const readinessPercent = computed(() => {
    const done = readinessItems.value.filter((i) => i.isDone).length;
    return Math.round((done / readinessItems.value.length) * 100);
  });

  watch(tagsRaw, (raw) => {
    if (isInternalSync) return;
    const parsed = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (parsed.length > 0) {
      task.value.metadata.tags = parsed;
    } else {
      delete task.value.metadata.tags;
    }
  });

  watch(
    task,
    (nextTask) => {
      if (isInternalSync) return;
      isInternalSync = true;
      fullJsonText.value = JSON.stringify(nextTask, null, 2);
      fullJsonError.value = null;
      isInternalSync = false;
    },
    { deep: true },
  );

  watch(fullJsonText, (raw) => {
    if (isInternalSync) return;
    if (!raw.trim()) {
      fullJsonError.value = "JSON задачи не может быть пустым";
      return;
    }
    try {
      const parsed = JSON.parse(raw) as TaskAst;
      if (!parsed || typeof parsed !== "object" || !parsed.sourceSet || !parsed.verifier) {
        fullJsonError.value = "Ожидается структура TaskAst с полями sourceSet и verifier";
        return;
      }
      fullJsonError.value = null;
      isInternalSync = true;
      task.value = parsed;
      tagsRaw.value = (parsed.metadata?.tags ?? []).join(", ");
      selectedTarget.value = { kind: "set", path: [] };
      isInternalSync = false;
    } catch (err) {
      fullJsonError.value =
        err instanceof Error ? `Ошибка JSON: ${err.message}` : "Некорректный JSON";
    }
  });

  function getNodeAtPath(root: unknown, path: Array<string | number>): unknown {
    let curr: unknown = root;
    for (const seg of path) {
      if (curr == null || typeof curr !== "object") return undefined;
      curr = (curr as Record<string | number, unknown>)[seg];
    }
    return curr;
  }

  function setNodeAtPath(root: unknown, path: Array<string | number>, nextValue: unknown): void {
    if (path.length === 0) return;
    let curr: unknown = root;
    for (let i = 0; i < path.length - 1; i++) {
      if (curr == null || typeof curr !== "object") return;
      curr = (curr as Record<string | number, unknown>)[path[i]];
    }
    if (curr != null && typeof curr === "object") {
      (curr as Record<string | number, unknown>)[path[path.length - 1]] = nextValue;
    }
  }

  const selectedNode = computed<SetNode | AstNode | null>(() => {
    const sel = selectedTarget.value;
    const root = sel.kind === "set" ? task.value.sourceSet : task.value.verifier;
    const found = getNodeAtPath(root, sel.path);
    return found && typeof found === "object" ? (found as SetNode | AstNode) : null;
  });

  function updateSelectedNode(nextNode: SetNode | AstNode) {
    const sel = selectedTarget.value;
    if (sel.path.length === 0) {
      if (sel.kind === "set") {
        task.value.sourceSet = nextNode as SetNode;
      } else {
        task.value.verifier = nextNode as AstNode;
      }
      return;
    }
    const root = sel.kind === "set" ? task.value.sourceSet : task.value.verifier;
    setNodeAtPath(root, sel.path, nextNode);
  }

  function clearAlerts() {
    alertError.value = null;
    alertSuccess.value = null;
  }

  function applyLoadedTask(loaded: TaskAst) {
    isInternalSync = true;
    task.value = {
      id: loaded.id || crypto.randomUUID(),
      metadata: {
        name: loaded.metadata?.name ?? "",
        desc: loaded.metadata?.desc ?? "",
        ...(loaded.metadata?.category ? { category: loaded.metadata.category } : {}),
        ...(loaded.metadata?.tags?.length ? { tags: [...loaded.metadata.tags] } : {}),
        ...(loaded.metadata?.images?.length ? { images: [...loaded.metadata.images] } : {}),
      },
      systemInfo: {
        isAutoConverted: loaded.systemInfo?.isAutoConverted ?? false,
        sourceFormat: loaded.systemInfo?.sourceFormat ?? "native-json",
        isBuiltIn: false,
      },
      sourceSet: JSON.parse(JSON.stringify(loaded.sourceSet)) as SetNode,
      verifier: JSON.parse(JSON.stringify(loaded.verifier)) as AstNode,
    };
    tagsRaw.value = (loaded.metadata?.tags ?? []).join(", ");
    fullJsonText.value = JSON.stringify(task.value, null, 2);
    fullJsonError.value = null;
    selectedTarget.value = { kind: "set", path: [] };
    isInternalSync = false;

    runnerStats.value = null;
    runnerError.value = null;
  }

  function resetToNewTask() {
    clearAlerts();
    applyLoadedTask(createEmptyCombTask());
    activeTab.value = "main";
    alertSuccess.value = "Создан чистый шаблон новой задачи";
  }

  async function importFromJsonFile(file: File) {
    clearAlerts();
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<TaskAst>;
      if (!parsed || typeof parsed !== "object" || !parsed.sourceSet || !parsed.verifier) {
        throw new Error(
          "Файл не соответствует формату TaskAst (отсутствуют sourceSet или verifier)",
        );
      }
      applyLoadedTask(parsed as TaskAst);
      alertSuccess.value = `Задача «${task.value.metadata.name || file.name}» загружена`;
    } catch (err) {
      alertError.value = err instanceof Error ? err.message : "Не удалось прочитать JSON-файл";
    }
  }

  async function runVerification(): Promise<RunnerStats | null> {
    runnerError.value = null;
    if (fullJsonError.value) {
      runnerError.value = "Исправьте ошибки в JSON перед запуском";
      return null;
    }

    isRunning.value = true;
    try {
      const snapshot: TaskAst = {
        ...JSON.parse(JSON.stringify(task.value)),
        id: `preview-${Date.now()}`,
      };
      const res = await solveTaskInWorker(snapshot);
      const stats: RunnerStats = {
        valid: res.valid,
        total: res.total,
        durationMs: res.durationMs,
      };
      runnerStats.value = stats;
      return stats;
    } catch (err) {
      runnerError.value = err instanceof Error ? err.message : "Ошибка выполнения верификатора";
      return null;
    } finally {
      isRunning.value = false;
    }
  }

  async function saveToDatabase() {
    clearAlerts();
    if (!task.value.metadata.name.trim()) {
      alertError.value = "Укажите название задачи на вкладке «Основное»";
      activeTab.value = "main";
      return;
    }
    if (!task.value.metadata.desc.trim()) {
      alertError.value = "Заполните формулировку задачи на вкладке «Основное»";
      activeTab.value = "main";
      return;
    }
    if (fullJsonError.value) {
      alertError.value = "Исправьте синтаксис JSON перед сохранением";
      activeTab.value = "model";
      return;
    }

    try {
      const cleanTask: TaskAst = JSON.parse(JSON.stringify(task.value));
      if (!cleanTask.metadata.category?.trim()) {
        delete cleanTask.metadata.category;
      } else {
        cleanTask.metadata.category = cleanTask.metadata.category.trim();
      }

      const existing = storage.getById(cleanTask.id);
      if (existing && !existing.systemInfo?.isBuiltIn) {
        await storage.update(cleanTask);
        alertSuccess.value = `Задача «${cleanTask.metadata.name}» обновлена в базе`;
      } else {
        const created = await storage.add({
          ...cleanTask,
          id: existing?.systemInfo?.isBuiltIn ? crypto.randomUUID() : cleanTask.id,
        });
        task.value.id = created.id;
        alertSuccess.value = `Задача «${created.metadata.name}» сохранена в базу задач`;
      }
    } catch (err) {
      alertError.value = err instanceof Error ? err.message : "Ошибка сохранения в IndexedDB";
    }
  }

  function downloadTaskJson() {
    clearAlerts();
    const safeTitle = (task.value.metadata.name.trim() || `comb_task_${Date.now()}`).replace(
      /[\\/:*?"<>|]+/g,
      "_",
    );
    downloadText(JSON.stringify(task.value, null, 2), `${safeTitle}.json`, "application/json");
  }

  return {
    activeTab,
    task,
    tagsRaw,
    selectedTarget,
    selectedNode,
    updateSelectedNode,
    modelPaneMode,
    fullJsonText,
    fullJsonError,
    alertError,
    alertSuccess,
    isRunning,
    runnerStats,
    runnerError,
    existingCategories,
    isExistingInDb,
    readinessItems,
    readinessPercent,
    resetToNewTask,
    importFromJsonFile,
    runVerification,
    saveToDatabase,
    downloadTaskJson,
  };
}
