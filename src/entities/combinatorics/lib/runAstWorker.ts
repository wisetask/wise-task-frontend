import type { RationalFraction } from "../model/evaluator";
import type { TaskAst } from "../model/types";
import EvaluatorWorker from "./evaluator.worker?worker";
import type { WorkerResponse } from "./evaluator.worker";

export interface AstSolveResult {
  valid: number;
  total: number;
  fraction?: RationalFraction;
  listValues?: number[];
  foundIndex?: number;
  durationMs: number;
}

const cache = new Map<string, AstSolveResult>();
let worker: Worker | null = null;
let seq = 0;

function getWorker(): Worker {
  if (!worker) {
    worker = new EvaluatorWorker();
  }
  return worker;
}

export function solveTaskInWorker(
  task: TaskAst,
  options: {
    skipCache?: boolean;
    runtimeParams?: Record<string, number | string>;
    maxIterations?: number;
  } = {},
): Promise<AstSolveResult> {
  const skipCache =
    options.skipCache ||
    task.id.startsWith("preview-") ||
    (options.runtimeParams && Object.keys(options.runtimeParams).length > 0);

  if (!skipCache) {
    const cached = cache.get(task.id);
    if (cached) {
      return Promise.resolve(cached);
    }
  }

  const plainTask = JSON.parse(JSON.stringify(task)) as TaskAst;
  const requestId = ++seq;

  return new Promise((resolve, reject) => {
    const w = getWorker();

    const cleanup = () => {
      w.removeEventListener("message", onMessage);
      w.removeEventListener("error", onError);
    };

    const onMessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.requestId !== requestId) return;
      cleanup();

      if (event.data.error) {
        reject(new Error(event.data.error));
      } else {
        const res: AstSolveResult = {
          valid: event.data.valid ?? 0,
          total: event.data.total ?? 0,
          fraction: event.data.fraction,
          listValues: event.data.listValues,
          foundIndex: event.data.foundIndex,
          durationMs: event.data.durationMs ?? 0,
        };
        if (!skipCache) {
          cache.set(task.id, res);
        }
        resolve(res);
      }
    };
    const onError = (event: ErrorEvent) => {
      cleanup();
      reject(new Error(event.message || "Сбой выполнения Web Worker"));
    };

    w.addEventListener("message", onMessage);
    w.addEventListener("error", onError);
    w.postMessage({
      requestId,
      task: plainTask,
      runtimeParams: options.runtimeParams,
      maxIterations: options.maxIterations,
    });
  });
}

export function invalidateTaskCache(taskId?: string): void {
  if (taskId) {
    cache.delete(taskId);
  } else {
    cache.clear();
  }
}
