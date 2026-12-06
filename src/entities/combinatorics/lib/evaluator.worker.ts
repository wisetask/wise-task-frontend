import { AstEvaluator } from "../model/evaluator";
import type { TaskAst } from "../model/types";

export interface WorkerRequest {
  requestId: number;
  task: TaskAst;
}

export interface WorkerResponse {
  requestId: number;
  valid?: number;
  total?: number;
  durationMs?: number;
  error?: string;
}

const evaluator = new AstEvaluator();

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { requestId, task } = event.data;
  try {
    const t0 = performance.now();
    const { valid, total } = evaluator.countValid(task);
    const durationMs = Math.round((performance.now() - t0) * 10) / 10;

    const response: WorkerResponse = {
      requestId,
      valid,
      total,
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
