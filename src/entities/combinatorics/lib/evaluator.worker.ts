import { AstEvaluator, type RationalFraction } from "../model/evaluator";
import type { TaskAst } from "../model/types";

export interface WorkerRequest {
  requestId: number;
  task: TaskAst;
  runtimeParams?: Record<string, number | string>;
}

export interface WorkerResponse {
  requestId: number;
  valid?: number;
  total?: number;
  fraction?: RationalFraction;
  listValues?: number[];
  foundIndex?: number;
  durationMs?: number;
  error?: string;
}

const evaluator = new AstEvaluator();

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { requestId, task, runtimeParams } = event.data;
  try {
    const t0 = performance.now();
    const solved = evaluator.solve(task, runtimeParams);
    const durationMs = Math.round((performance.now() - t0) * 10) / 10;

    const response: WorkerResponse = {
      requestId,
      valid: solved.valid,
      total: solved.total,
      fraction: solved.fraction,
      listValues: solved.listValues,
      foundIndex: solved.foundIndex,
      durationMs,
    };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      requestId,
      error: err instanceof Error ? err.message : "Ошибка выполнения верификатора",
    };
    self.postMessage(response);
  }
};
