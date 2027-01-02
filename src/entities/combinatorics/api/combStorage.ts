import { ref } from "vue";
import type { TaskAst } from "../model/types";
import VERIFIED_MIGRATED_TASKS from "../model/verified_tasks_bundle.json";

const DB_NAME = "wisetask_combinatorics_v1";
const DB_VERSION = 1;
const STORE_TASKS = "tasks";

function deterministicUuid(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;

  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
    h3 = Math.imul(h3 ^ (ch * 31), 0xc2b2ae35);
    h4 = Math.imul(h4 ^ (ch + (i << 3)), 0x27d4eb2f);
  }

  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, "0");
  const raw = hex(h1) + hex(h2) + hex(h3) + hex(h4);

  return [
    raw.slice(0, 8),
    raw.slice(8, 12),
    `5${raw.slice(13, 16)}`,
    `${((parseInt(raw.slice(16, 17), 16) & 0x3) | 0x8).toString(16)}${raw.slice(17, 20)}`,
    raw.slice(20, 32),
  ].join("-");
}

function resolveBuiltinTaskId(t: TaskAst): string {
  if (t.id && isValidUuid(t.id)) {
    return t.id;
  }
  const seed = `${t.id ?? ""}|${t.metadata.category ?? ""}|${t.metadata.name}`;
  return deterministicUuid(seed);
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TASKS)) {
        db.createObjectStore(STORE_TASKS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllTasks(): Promise<TaskAst[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TASKS, "readonly");
    const store = tx.objectStore(STORE_TASKS);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as TaskAst[]);
    req.onerror = () => reject(req.error);
  });
}

async function getTaskFromDb(id: string): Promise<TaskAst | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TASKS, "readonly");
    const req = tx.objectStore(STORE_TASKS).get(id);
    req.onsuccess = () => resolve(req.result as TaskAst | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function putTasks(tasks: TaskAst[]): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TASKS, "readwrite");
    const store = tx.objectStore(STORE_TASKS);
    for (const task of tasks) {
      store.put(JSON.parse(JSON.stringify(task)));
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteTaskFromDb(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TASKS, "readwrite");
    tx.objectStore(STORE_TASKS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function clearTasksDb(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TASKS, "readwrite");
    tx.objectStore(STORE_TASKS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function isValidUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

const tasks = ref<TaskAst[]>([]);
const isReady = ref(false);
let initPromise: Promise<void> | null = null;

async function refreshTasks(): Promise<void> {
  tasks.value = await getAllTasks();
}

const ALL_BUILTIN_TASKS: TaskAst[] = [
  // ...DEFAULT_COMB_TASKS,
  ...(VERIFIED_MIGRATED_TASKS as TaskAst[]),
];

async function initStorage(): Promise<void> {
  try {
    const existing = await getAllTasks();
    const existingById = new Map(existing.map((t) => [t.id, t]));
    const existingBuiltinByName = new Map(
      existing.filter((t) => t.systemInfo?.isBuiltIn).map((t) => [t.metadata.name, t]),
    );

    const toPut: TaskAst[] = [];
    const toDeleteIds: string[] = [];

    for (const t of ALL_BUILTIN_TASKS) {
      const stableId = resolveBuiltinTaskId(t);
      const existingByName = existingBuiltinByName.get(t.metadata.name);

      if (!existingById.has(stableId)) {
        if (existingByName && existingByName.id !== stableId) {
          toDeleteIds.push(existingByName.id);
        }

        toPut.push({
          ...t,
          id: stableId,
          systemInfo: {
            ...t.systemInfo,
            isBuiltIn: true,
            sourceFormat: t.systemInfo?.sourceFormat ?? "native-json",
          },
        });
      }
    }

    for (const oldId of toDeleteIds) {
      await deleteTaskFromDb(oldId);
    }

    if (toPut.length > 0) {
      await putTasks(toPut);
    }

    await refreshTasks();
  } catch (e) {
    console.error("Ошибка инициализации IndexedDB комбинаторики:", e);
  } finally {
    isReady.value = true;
  }
}

export function useCombTaskStorage() {
  if (!initPromise) {
    initPromise = initStorage();
  }

  async function whenReady(): Promise<void> {
    if (initPromise) await initPromise;
  }

  async function add(newTask: Omit<TaskAst, "id"> & { id?: string }): Promise<TaskAst> {
    await whenReady();
    const taskWithId: TaskAst = {
      ...newTask,
      id: newTask.id && isValidUuid(newTask.id) ? newTask.id : crypto.randomUUID(),
      systemInfo: {
        ...newTask.systemInfo,
        isAutoConverted: newTask.systemInfo?.isAutoConverted ?? false,
        isBuiltIn: false,
      },
    };
    await putTasks([taskWithId]);
    await refreshTasks();
    return taskWithId;
  }

  async function addBatch(newTasks: TaskAst[]): Promise<void> {
    await whenReady();
    const prepared: TaskAst[] = newTasks.map((t) => ({
      ...t,
      id: t.id && isValidUuid(t.id) ? t.id : crypto.randomUUID(),
      systemInfo: {
        ...t.systemInfo,
        isBuiltIn: false,
      },
    }));
    await putTasks(prepared);
    await refreshTasks();
  }

  async function update(updatedTask: TaskAst): Promise<void> {
    await whenReady();
    await putTasks([updatedTask]);
    await refreshTasks();
  }

  async function remove(id: string): Promise<boolean> {
    await whenReady();
    const task = await getTaskFromDb(id);
    if (task?.systemInfo?.isBuiltIn) {
      return false;
    }
    await deleteTaskFromDb(id);
    await refreshTasks();
    return true;
  }

  async function resetToDefaults(): Promise<void> {
    await clearTasksDb();
    initPromise = initStorage();
    await initPromise;
  }

  function getById(id: string): TaskAst | undefined {
    return tasks.value.find((t) => t.id === id);
  }

  return {
    tasks,
    isReady,
    whenReady,
    add,
    addBatch,
    update,
    remove,
    resetToDefaults,
    getById,
  };
}
