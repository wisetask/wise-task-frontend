import { computed, onBeforeUnmount, ref, watch, nextTick } from "vue";
import {
  decodeLegacyXml,
  solveTaskInWorker,
  useCombTaskStorage,
  XmlTaskConverter,
  type AstNode,
  type SetNode,
  type TaskAst,
  type RationalFraction,
} from "@/entities/combinatorics";
import { downloadText } from "@/shared/lib/downloadText";
import { clearCombDraft, loadCombDraft, saveCombDraft } from "../lib/savedCombDraft";
import {
  cloneNode,
  collectCollapsibleIds,
  createDefaultAstNode,
  createDefaultSetNode,
  createEmptyCombTask,
  estimateSetMetrics,
  flattenVisibleTree,
  parseTargetId,
  targetId,
  type SelectedTarget,
  type VisibleTreeItem,
} from "./astFactories";

export type CombConstructorTab = "main" | "model" | "student";

export interface RunnerStats {
  valid: number;
  total: number;
  fraction?: RationalFraction;
  listValues?: number[];
  foundIndex?: number;
  durationMs: number;
}

export interface ConstructorToast {
  key: number;
  text: string;
  actionText: string;
  action: (() => void) | null;
}

interface HistorySnapshot {
  sourceSet: SetNode;
  verifier: AstNode;
}

const MAX_HISTORY = 40;

export function useCombConstructor() {
  const storage = useCombTaskStorage();

  const restoredDraft = loadCombDraft();
  const activeTab = ref<CombConstructorTab>("main");
  const task = ref<TaskAst>(restoredDraft ?? createEmptyCombTask());
  const tagsRaw = ref((task.value.metadata.tags ?? []).join(", "));

  const isDraftSaved = ref(true);
  const savePulse = ref(0);
  const hasUnsavedDbChanges = ref(false);
  const isClearing = ref(false);
  const clearedBackup = ref<TaskAst | null>(null);

  const selectedIds = ref<string[]>([targetId("set", [])]);
  const anchorId = ref<string>(targetId("set", []));
  const collapsedIds = ref<Set<string>>(new Set());

  const undoStack = ref<HistorySnapshot[]>([]);
  const redoStack = ref<HistorySnapshot[]>([]);
  const clipboardNode = ref<{ kind: "set" | "ast"; node: SetNode | AstNode } | null>(null);

  const modelPaneMode = ref<"tree" | "json">("tree");
  const fullJsonText = ref(JSON.stringify(task.value, null, 2));
  const fullJsonError = ref<string | null>(null);
  let isInternalSync = false;
  let isHistoryApplying = false;
  let jsonEditSessionPushed = false;

  const alertError = ref<string | null>(null);
  const alertSuccess = ref<string | null>(null);
  const toast = ref<ConstructorToast | null>(null);
  let toastSeq = 0;
  let toastTimer = 0;

  const isRunning = ref(false);
  const runnerStats = ref<RunnerStats | null>(null);
  const runnerError = ref<string | null>(null);

  const primaryTarget = computed<SelectedTarget>(() => {
    const lastId = selectedIds.value[selectedIds.value.length - 1];
    return lastId ? parseTargetId(lastId) : { kind: "set", path: [] };
  });

  const visibleItems = computed<VisibleTreeItem[]>(() => [
    ...flattenVisibleTree("set", task.value.sourceSet, collapsedIds.value),
    ...flattenVisibleTree("ast", task.value.verifier, collapsedIds.value),
  ]);

  const selectedItems = computed<VisibleTreeItem[]>(() => {
    const idSet = new Set(selectedIds.value);
    return visibleItems.value.filter((item) => idSet.has(item.id));
  });

  const setMetrics = computed(() => estimateSetMetrics(task.value.sourceSet));

  const canUndo = computed(() => undoStack.value.length > 0);
  const canRedo = computed(() => redoStack.value.length > 0);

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

  function pushHistory() {
    if (isHistoryApplying) return;
    undoStack.value.push({
      sourceSet: cloneNode(task.value.sourceSet),
      verifier: cloneNode(task.value.verifier),
    });
    if (undoStack.value.length > MAX_HISTORY) {
      undoStack.value.shift();
    }
    redoStack.value = [];
  }

  function undoTree() {
    const prev = undoStack.value.pop();
    if (!prev) return;
    redoStack.value.push({
      sourceSet: cloneNode(task.value.sourceSet),
      verifier: cloneNode(task.value.verifier),
    });
    isHistoryApplying = true;
    task.value.sourceSet = prev.sourceSet;
    task.value.verifier = prev.verifier;
    isHistoryApplying = false;
    runnerStats.value = null;
    showToast("Действие отменено (Undo)");
  }

  function redoTree() {
    const next = redoStack.value.pop();
    if (!next) return;
    undoStack.value.push({
      sourceSet: cloneNode(task.value.sourceSet),
      verifier: cloneNode(task.value.verifier),
    });
    isHistoryApplying = true;
    task.value.sourceSet = next.sourceSet;
    task.value.verifier = next.verifier;
    isHistoryApplying = false;
    runnerStats.value = null;
    showToast("Действие возвращено (Redo)");
  }

  function showToast(text: string, actionText = "", action: (() => void) | null = null) {
    toast.value = { key: ++toastSeq, text, actionText, action };
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.value = null;
    }, 5500);
  }

  function runToastAction() {
    if (toast.value?.action) toast.value.action();
    toast.value = null;
  }

  watch(modelPaneMode, () => {
    jsonEditSessionPushed = false;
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
    () => [task.value.sourceSet, task.value.verifier],
    () => {
      if (isInternalSync || isHistoryApplying) return;
      runnerStats.value = null;
      runnerError.value = null;
    },
    { deep: true },
  );

  watch(
    task,
    (nextTask) => {
      isDraftSaved.value = saveCombDraft(nextTask);
      savePulse.value += 1;

      if (isInternalSync) return;
      hasUnsavedDbChanges.value = true;
      const serialized = JSON.stringify(nextTask, null, 2);
      if (fullJsonText.value !== serialized) {
        isInternalSync = true;
        fullJsonText.value = serialized;
        fullJsonError.value = null;
        nextTick(() => {
          isInternalSync = false;
        });
      }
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
      if (!jsonEditSessionPushed) {
        pushHistory();
        jsonEditSessionPushed = true;
      }
      hasUnsavedDbChanges.value = true;
      runnerStats.value = null;
      isInternalSync = true;
      task.value = {
        ...parsed,
        metadata: {
          name: parsed.metadata?.name ?? "",
          desc: parsed.metadata?.desc ?? "",
          ...(parsed.metadata?.category ? { category: parsed.metadata.category } : {}),
          ...(parsed.metadata?.tags?.length ? { tags: [...parsed.metadata.tags] } : {}),
          ...(parsed.metadata?.images?.length ? { images: [...parsed.metadata.images] } : {}),
        },
      };
      tagsRaw.value = (parsed.metadata?.tags ?? []).join(", ");
      selectedIds.value = [targetId("set", [])];
      anchorId.value = targetId("set", []);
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
    const sel = primaryTarget.value;
    const root = sel.kind === "set" ? task.value.sourceSet : task.value.verifier;
    const found = getNodeAtPath(root, sel.path);
    return found && typeof found === "object" ? (found as SetNode | AstNode) : null;
  });

  function updateNodeAt(
    kind: "set" | "ast",
    path: Array<string | number>,
    nextNode: SetNode | AstNode,
  ) {
    pushHistory();
    if (path.length === 0) {
      if (kind === "set") {
        task.value.sourceSet = nextNode as SetNode;
      } else {
        task.value.verifier = nextNode as AstNode;
      }
      return;
    }
    const root = kind === "set" ? task.value.sourceSet : task.value.verifier;
    setNodeAtPath(root, path, nextNode);
  }

  function updateSelectedNode(nextNode: SetNode | AstNode) {
    const sel = primaryTarget.value;
    updateNodeAt(sel.kind, sel.path, nextNode);
  }

  function selectSingle(target: SelectedTarget) {
    const id = targetId(target.kind, target.path);
    selectedIds.value = [id];
    anchorId.value = id;
  }

  function handleNodeClick(
    target: SelectedTarget,
    modifiers: { ctrl?: boolean; shift?: boolean } = {},
  ) {
    const id = targetId(target.kind, target.path);

    if (modifiers.shift) {
      const list = visibleItems.value;
      const startIdx = list.findIndex((i) => i.id === anchorId.value);
      const endIdx = list.findIndex((i) => i.id === id);
      if (startIdx !== -1 && endIdx !== -1) {
        const [from, to] = startIdx <= endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
        const rangeIds = list.slice(from, to + 1).map((i) => i.id);
        selectedIds.value = modifiers.ctrl
          ? Array.from(new Set([...selectedIds.value, ...rangeIds]))
          : rangeIds;
        return;
      }
    }

    if (modifiers.ctrl) {
      if (selectedIds.value.includes(id)) {
        if (selectedIds.value.length > 1) {
          selectedIds.value = selectedIds.value.filter((x) => x !== id);
        }
      } else {
        selectedIds.value = [...selectedIds.value, id];
        anchorId.value = id;
      }
      return;
    }

    selectSingle(target);
  }

  function toggleCollapse(id: string) {
    const next = new Set(collapsedIds.value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    collapsedIds.value = next;
  }

  function collapseAllInTree(kind: "set" | "ast") {
    const root = kind === "set" ? task.value.sourceSet : task.value.verifier;
    const ids = collectCollapsibleIds(kind, root);
    const next = new Set(collapsedIds.value);
    for (const id of ids) next.add(id);
    collapsedIds.value = next;
  }

  function expandAllInTree(kind: "set" | "ast") {
    const prefix = `${kind}:`;
    const next = new Set(collapsedIds.value);
    for (const id of next) {
      if (id.startsWith(prefix)) next.delete(id);
    }
    collapsedIds.value = next;
  }

  function moveSelectionStep(delta: -1 | 1) {
    const list = visibleItems.value;
    if (list.length === 0) return;
    const currId = selectedIds.value[selectedIds.value.length - 1];
    const idx = list.findIndex((item) => item.id === currId);
    const nextIdx = idx === -1 ? 0 : Math.min(Math.max(0, idx + delta), list.length - 1);
    const target = list[nextIdx];
    selectSingle({ kind: target.kind, path: target.path });
  }

  function handleArrowHorizontal(dir: "left" | "right") {
    const list = visibleItems.value;
    const currId = selectedIds.value[selectedIds.value.length - 1];
    const idx = list.findIndex((item) => item.id === currId);
    if (idx === -1) return;
    const curr = list[idx];

    if (dir === "left") {
      if (!collapsedIds.value.has(curr.id) && list[idx + 1]?.path.length > curr.path.length) {
        toggleCollapse(curr.id);
      } else if (curr.parentPath !== null) {
        selectSingle({ kind: curr.kind, path: curr.parentPath });
      }
    } else {
      if (collapsedIds.value.has(curr.id)) {
        toggleCollapse(curr.id);
      } else if (
        list[idx + 1] &&
        list[idx + 1].kind === curr.kind &&
        list[idx + 1].path.length > curr.path.length
      ) {
        const child = list[idx + 1];
        selectSingle({ kind: child.kind, path: child.path });
      }
    }
  }

  function selectAllInActiveTree() {
    const activeKind = primaryTarget.value.kind;
    const allIds = visibleItems.value.filter((i) => i.kind === activeKind).map((i) => i.id);
    if (allIds.length > 0) {
      selectedIds.value = allIds;
    }
  }

  function clearMultiSelection() {
    if (selectedIds.value.length > 1) {
      const last = selectedIds.value[selectedIds.value.length - 1];
      selectedIds.value = [last];
      anchorId.value = last;
    }
  }

  async function copySelectedNode() {
    const node = selectedNode.value;
    const sel = primaryTarget.value;
    if (!node) return;

    const cloned = cloneNode(node);
    clipboardNode.value = { kind: sel.kind, node: cloned };

    try {
      await navigator.clipboard.writeText(JSON.stringify(cloned, null, 2));
    } catch {
      // ignore clipboard permission errors
    }
    showToast(`Узел ${node.type} скопирован`);
  }

  async function pasteToSelectedNode() {
    const sel = primaryTarget.value;
    const target = selectedNode.value;
    if (!target) return;

    let incoming: { kind: "set" | "ast"; node: SetNode | AstNode } | null = clipboardNode.value;

    try {
      const text = await navigator.clipboard.readText();
      if (text.trim().startsWith("{")) {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object" && typeof parsed.type === "string") {
          const isSetType = [
            "NumericSet",
            "DecartSet",
            "CombinationSet",
            "PermutationSet",
            "UnionSet",
            "SubSet",
            "EnumerationList",
            "PermutationWithRepetitionSet",
            "DistinctSet",
          ].includes(parsed.type);
          incoming = { kind: isSetType ? "set" : "ast", node: parsed };
        }
      }
    } catch {
      // fallback to internal clipboardNode
    }

    if (!incoming || incoming.kind !== sel.kind) {
      showToast(
        incoming ? "Нельзя вставить узел множества в верификатор и наоборот" : "Буфер обмена пуст",
      );
      return;
    }

    const cloned = cloneNode(incoming.node);
    if (target.type === "DecartSet" && incoming.kind === "set") {
      updateNodeAt("set", sel.path, {
        ...target,
        dimensions: [...target.dimensions, cloned as SetNode],
      });
      showToast(`Вставлено в DecartSet (${cloned.type})`);
      return;
    }
    if (target.type === "UnionSet" && incoming.kind === "set") {
      updateNodeAt("set", sel.path, {
        ...target,
        sets: [...target.sets, cloned as SetNode],
      });
      showToast(`Вставлено в UnionSet (${cloned.type})`);
      return;
    }
    if ((target.type === "And" || target.type === "Or") && incoming.kind === "ast") {
      updateNodeAt("ast", sel.path, {
        ...target,
        conditions: [...(target.conditions ?? []), cloned as AstNode],
      });
      showToast(`Вставлено в ${target.type} (${cloned.type})`);
      return;
    }

    updateNodeAt(sel.kind, sel.path, cloned);
    showToast(`Узел заменён на ${cloned.type}`);
  }

  function duplicateSelectedItems() {
    const items = selectedItems.value.filter(
      (i) => i.parentPath !== null && i.arrayKey !== null && i.arrayIndex !== null,
    );
    if (items.length === 0) {
      showToast("Дублировать можно только ветки внутри списков (And, Or, DecartSet, UnionSet)");
      return;
    }

    pushHistory();
    const sorted = [...items].sort((a, b) => (b.arrayIndex ?? 0) - (a.arrayIndex ?? 0));
    for (const item of sorted) {
      const root = item.kind === "set" ? task.value.sourceSet : task.value.verifier;
      const parent = item.parentPath!.length === 0 ? root : getNodeAtPath(root, item.parentPath!);
      if (!parent || typeof parent !== "object") continue;

      const arr = (parent as Record<string, unknown>)[item.arrayKey!];
      if (Array.isArray(arr) && item.arrayIndex !== null) {
        arr.splice(item.arrayIndex + 1, 0, cloneNode(item.node));
      }
    }
    showToast(`Дублировано веток: ${sorted.length}`);
  }

  function deleteSelectedItems() {
    const items = selectedItems.value;
    if (items.length === 0) return;

    const arrayItems = items.filter(
      (i) => i.parentPath !== null && i.arrayKey !== null && i.arrayIndex !== null,
    );

    if (arrayItems.length > 0) {
      pushHistory();
      const sorted = [...arrayItems].sort((a, b) => (b.arrayIndex ?? 0) - (a.arrayIndex ?? 0));
      let deletedCount = 0;

      for (const item of sorted) {
        const root = item.kind === "set" ? task.value.sourceSet : task.value.verifier;
        const parent = item.parentPath!.length === 0 ? root : getNodeAtPath(root, item.parentPath!);
        if (!parent || typeof parent !== "object") continue;

        const arr = (parent as Record<string, unknown>)[item.arrayKey!];
        if (Array.isArray(arr) && arr.length > 1 && item.arrayIndex !== null) {
          arr.splice(item.arrayIndex, 1);
          deletedCount++;
        }
      }

      if (deletedCount > 0) {
        const firstParent = sorted[sorted.length - 1];
        selectSingle({ kind: firstParent.kind, path: firstParent.parentPath! });
        showToast(`Удалено веток: ${deletedCount}`);
      } else {
        undoStack.value.pop();
        showToast("В списке должен оставаться хотя бы один элемент");
      }
      return;
    }

    if (items.length === 1) {
      const single = items[0];
      const replacement =
        single.kind === "set" ? createDefaultSetNode("NumericSet") : createDefaultAstNode("Equals");
      updateNodeAt(single.kind, single.path, replacement);
      showToast("Узел сброшен к значению по умолчанию");
    }
  }

  function wrapSelectedGroup(logicType: "And" | "Or") {
    const astItems = selectedItems.value.filter((i) => i.kind === "ast");
    if (astItems.length < 2) return;

    const nodes = astItems.map((i) => cloneNode(i.node as AstNode));
    const first = astItems[0];
    const wrapped: AstNode = { type: logicType, conditions: nodes };

    pushHistory();
    if (first.path.length === 0) {
      task.value.verifier = wrapped;
    } else {
      setNodeAtPath(task.value.verifier, first.path, wrapped);
    }

    const restArrayItems = astItems
      .slice(1)
      .filter((i) => i.parentPath !== null && i.arrayKey !== null && i.arrayIndex !== null)
      .sort((a, b) => (b.arrayIndex ?? 0) - (a.arrayIndex ?? 0));

    for (const item of restArrayItems) {
      const parent =
        item.parentPath!.length === 0
          ? task.value.verifier
          : getNodeAtPath(task.value.verifier, item.parentPath!);
      if (!parent || typeof parent !== "object") continue;
      const arr = (parent as Record<string, unknown>)[item.arrayKey!];
      if (Array.isArray(arr) && arr.length > 1 && item.arrayIndex !== null) {
        arr.splice(item.arrayIndex, 1);
      }
    }

    selectSingle({ kind: "ast", path: first.path });
    showToast(`Объединено ${nodes.length} узлов в ${logicType}`);
  }

  function unwrapPrimaryNode() {
    const sel = primaryTarget.value;
    const node = selectedNode.value;
    if (!node) return;

    if (sel.kind === "set") {
      const s = node as SetNode;
      if (s.type === "CombinationSet" || s.type === "PermutationSet" || s.type === "SubSet") {
        updateNodeAt("set", sel.path, cloneNode(s.element));
        showToast("Внешняя обёртка снята");
      } else if (s.type === "DecartSet" && s.dimensions.length === 1) {
        updateNodeAt("set", sel.path, cloneNode(s.dimensions[0]));
        showToast("Внешняя обёртка снята");
      } else if (s.type === "UnionSet" && s.sets.length === 1) {
        updateNodeAt("set", sel.path, cloneNode(s.sets[0]));
        showToast("Внешняя обёртка снята");
      }
      return;
    }

    const a = node as AstNode;
    if (a.type === "Not") {
      updateNodeAt("ast", sel.path, cloneNode(a.condition));
      showToast("Отрицание Not снято");
    } else if (a.type === "Abs") {
      updateNodeAt("ast", sel.path, cloneNode(a.value));
      showToast("Обёртка Abs снята");
    } else if ((a.type === "And" || a.type === "Or") && a.conditions && a.conditions.length > 0) {
      updateNodeAt("ast", sel.path, cloneNode(a.conditions[0]));
      showToast(`Узел ${a.type} развёрнут до первого условия`);
    }
  }

  function clearAlerts() {
    alertError.value = null;
    alertSuccess.value = null;
  }

  function applyLoadedTask(loaded: TaskAst, markUnsaved = true) {
    isInternalSync = true;
    task.value = {
      id: loaded.id || crypto.randomUUID(),
      metadata: {
        name: loaded.metadata?.name ?? "",
        desc: loaded.metadata?.desc ?? "",
        ...(loaded.metadata?.category ? { category: loaded.metadata.category } : {}),
        ...(loaded.metadata?.tags?.length ? { tags: [...loaded.metadata.tags] } : {}),
        ...(loaded.metadata?.images?.length ? { images: [...loaded.metadata.images] } : {}),
        ...(loaded.params ? { params: { ...loaded.params } } : {}),
        ...(loaded.verifierOptions ? { verifierOptions: cloneNode(loaded.verifierOptions) } : {}),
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
    selectSingle({ kind: "set", path: [] });
    undoStack.value = [];
    redoStack.value = [];
    jsonEditSessionPushed = false;
    hasUnsavedDbChanges.value = markUnsaved;
    isInternalSync = false;

    runnerStats.value = null;
    runnerError.value = null;
  }

  function clearDraftWithUndo() {
    clearAlerts();
    clearedBackup.value = cloneNode(task.value);
    clearCombDraft();
    applyLoadedTask(createEmptyCombTask(), false);
    activeTab.value = "main";
    isClearing.value = false;
    showToast("Черновик очищен.", "Вернуть", () => {
      if (clearedBackup.value) {
        applyLoadedTask(clearedBackup.value, true);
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
        applyLoadedTask(converted, true);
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
      applyLoadedTask(
        {
          id: parsed.id ?? crypto.randomUUID(),
          metadata: {
            name: parsed.metadata?.name ?? file.name.replace(/\.json$/i, ""),
            desc: parsed.metadata?.desc ?? "",
            category: parsed.metadata?.category,
            tags: parsed.metadata?.tags,
            images: parsed.metadata?.images,
          },
          systemInfo: parsed.systemInfo,
          sourceSet: parsed.sourceSet,
          verifier: parsed.verifier,
        },
        true,
      );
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
      const res = await solveTaskInWorker(snapshot, { skipCache: true });
      const stats: RunnerStats = {
        valid: res.valid,
        total: res.total,
        fraction: res.fraction,
        listValues: res.listValues,
        foundIndex: res.foundIndex,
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
      hasUnsavedDbChanges.value = false;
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
    hasUnsavedDbChanges,
    isClearing,
    selectedIds,
    selectedItems,
    primaryTarget,
    selectedNode,
    setMetrics,
    collapsedIds,
    canUndo,
    canRedo,
    undoTree,
    redoTree,
    selectSingle,
    handleNodeClick,
    toggleCollapse,
    collapseAllInTree,
    expandAllInTree,
    moveSelectionStep,
    handleArrowHorizontal,
    selectAllInActiveTree,
    clearMultiSelection,
    updateNodeAt,
    updateSelectedNode,
    copySelectedNode,
    pasteToSelectedNode,
    duplicateSelectedItems,
    deleteSelectedItems,
    wrapSelectedGroup,
    unwrapPrimaryNode,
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
    clearDraftWithUndo,
    importFromFile,
    runVerification,
    saveToDatabase,
    downloadTaskJson,
  };
}
