import { computed, onBeforeUnmount, ref, watch } from "vue";
import {
  decodeLegacyXml,
  solveTaskInWorker,
  useCombTaskStorage,
  XmlTaskConverter,
  type AstNode,
  type SetNode,
  type TaskAst,
} from "@/entities/combinatorics";
import { downloadText } from "@/shared/lib/downloadText";
import { clearCombDraft, loadCombDraft, saveCombDraft } from "../lib/savedCombDraft";
import {
  cloneNode,
  createEmptyCombTask,
  type CombTaskTemplate,
  type SelectedTarget,
} from "./astFactories";

export type CombConstructorTab = "main" | "model" | "student";

export interface RunnerStats {
  valid: number;
  total: number;
  durationMs: number;
}

export interface ConstructorToast {
  key: number;
  text: string;
  actionText: string;
  action: (() => void) | null;
}

export function useCombConstructor() {
  const storage = useCombTaskStorage();

  const restoredDraft = loadCombDraft();
  const activeTab = ref<CombConstructorTab>("main");
  const task = ref<TaskAst>(restoredDraft ?? createEmptyCombTask());
  const tagsRaw = ref((task.value.metadata.tags ?? []).join(", "));

  const isDraftSaved = ref(true);
  const savePulse = ref(0);
  const isClearing = ref(false);
  const clearedBackup = ref<TaskAst | null>(null);

  const selectedTarget = ref<SelectedTarget>({ kind: "set", path: [] });

  const modelPaneMode = ref<"tree" | "json">("tree");
  const fullJsonText = ref(JSON.stringify(task.value, null, 2));
  const fullJsonError = ref<string | null>(null);
  let isInternalSync = false;

  const alertError = ref<string | null>(null);
  const alertSuccess = ref<string | null>(null);
  const toast = ref<ConstructorToast | null>(null);
  let toastSeq = 0;
  let toastTimer = 0;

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

  function showToast(text: string, actionText = "", action: (() => void) | null = null) {
    toast.value = { key: ++toastSeq, text, actionText, action };
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.value = null;
    }, 6500);
  }

  function runToastAction() {
    if (toast.value?.action) {
      toast.value.action();
    }
    toast.value = null;
  }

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
      isDraftSaved.value = saveCombDraft(nextTask);
      savePulse.value += 1;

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
      sourceSet: cloneNode(loaded.sourceSet),
      verifier: cloneNode(loaded.verifier),
    };
    tagsRaw.value = (loaded.metadata?.tags ?? []).join(", ");
    fullJsonText.value = JSON.stringify(task.value, null, 2);
    fullJsonError.value = null;
    selectedTarget.value = { kind: "set", path: [] };
    isInternalSync = false;

    runnerStats.value = null;
    runnerError.value = null;
  }

  function applyTemplate(tpl: CombTaskTemplate) {
    clearAlerts();
    const built = tpl.build();
    applyLoadedTask({
      id: task.value.id,
      metadata: {
        name: task.value.metadata.name.trim() ? task.value.metadata.name : built.metadata.name,
        desc: task.value.metadata.desc.trim() ? task.value.metadata.desc : built.metadata.desc,
        category: task.value.metadata.category?.trim()
          ? task.value.metadata.category
          : built.metadata.category,
        tags:
          task.value.metadata.tags && task.value.metadata.tags.length > 0
            ? task.value.metadata.tags
            : built.metadata.tags,
      },
      sourceSet: built.sourceSet,
      verifier: built.verifier,
    });
    showToast(`Применён шаблон «${tpl.title}»`);
  }

  function clearDraftWithUndo() {
    clearAlerts();
    clearedBackup.value = cloneNode(task.value);
    clearCombDraft();
    applyLoadedTask(createEmptyCombTask());
    activeTab.value = "main";
    isClearing.value = false;
    showToast("Черновик очищен.", "Вернуть", () => {
      if (clearedBackup.value) {
        applyLoadedTask(clearedBackup.value);
        clearedBackup.value = null;
      }
    });
  }

  async function importFromFile(file: File) {
    clearAlerts();
    try {
      if (file.name.toLowerCase().endsWith(".xml")) {
        const buffer = await file.arrayBuffer();
        const decoded = decodeLegacyXml(buffer).replace(
          /encoding=["']windows-1251["']/i,
          'encoding="utf-8"',
        );
        const converted = new XmlTaskConverter(decoded).convert();
        applyLoadedTask(converted);
        alertSuccess.value = `Legacy XML «${converted.metadata.name || file.name}» импортирован в конструктор`;
        return;
      }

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
      alertError.value = err instanceof Error ? err.message : "Не удалось импортировать файл";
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
        ...cloneNode(task.value),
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
      const cleanTask: TaskAst = cloneNode(task.value);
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
      saveCombDraft(task.value);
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

  onBeforeUnmount(() => {
    window.clearTimeout(toastTimer);
  });

  return {
    activeTab,
    task,
    tagsRaw,
    isDraftSaved,
    savePulse,
    isClearing,
    selectedTarget,
    selectedNode,
    updateSelectedNode,
    modelPaneMode,
    fullJsonText,
    fullJsonError,
    alertError,
    alertSuccess,
    toast,
    showToast,
    runToastAction,
    isRunning,
    runnerStats,
    runnerError,
    existingCategories,
    isExistingInDb,
    readinessItems,
    readinessPercent,
    applyTemplate,
    clearDraftWithUndo,
    importFromFile,
    runVerification,
    saveToDatabase,
    downloadTaskJson,
  };
}
