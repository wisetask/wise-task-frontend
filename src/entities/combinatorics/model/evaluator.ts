import * as iterators from "../lib/mathIterators";
import { AstEvaluationError } from "./errors";
import type {
  AbsNode,
  AggregateNode,
  AstNode,
  CompareNode,
  LogicNode,
  MathNode,
  NotNode,
  SetNode,
  TaskAst,
} from "./types";

export type EvalValue =
  number | boolean | string | null | undefined | EvalValue[] | { [key: string]: EvalValue };

export type Environment = Record<string, EvalValue>;

export interface EvaluationContext {
  evaluate(node: AstNode, env: Environment): EvalValue;
  generateSourceSet(node: SetNode): IterableIterator<EvalValue>;
}

type NodeEvaluator<T extends AstNode["type"] = AstNode["type"]> = (
  node: Extract<AstNode, { type: T }>,
  env: Environment,
  ctx: EvaluationContext,
) => EvalValue;

type SetGenerator<T extends SetNode["type"] = SetNode["type"]> = (
  node: Extract<SetNode, { type: T }>,
  ctx: EvaluationContext,
) => IterableIterator<EvalValue>;

type NodeEvaluatorRegistry = {
  [K in AstNode["type"]]: NodeEvaluator<K>;
};

type SetGeneratorRegistry = {
  [K in SetNode["type"]]: SetGenerator<K>;
};

function asNumber(val: EvalValue, node?: AstNode): number {
  if (typeof val === "number") return val;
  if (typeof val === "boolean") return val ? 1 : 0;
  throw new AstEvaluationError(`Ожидалось число, получено: ${typeof val}`, node);
}

function asArray(val: EvalValue, node?: AstNode): EvalValue[] {
  if (Array.isArray(val)) return val;
  throw new AstEvaluationError(`Ожидался массив, получено: ${typeof val}`, node);
}

function evaluateQuantifier(
  type: "Every" | "Exists" | "Count",
  node: Extract<AstNode, { type: "Every" | "Exists" | "Count" }>,
  env: Environment,
  ctx: EvaluationContext,
): EvalValue {
  const start =
    typeof node.range.start === "object"
      ? asNumber(ctx.evaluate(node.range.start, env), node)
      : node.range.start;
  const end =
    typeof node.range.end === "object"
      ? asNumber(ctx.evaluate(node.range.end, env), node)
      : node.range.end;

  let count = 0;
  for (const val of iterators.range(start, end)) {
    env[node.var] = val;
    const result = ctx.evaluate(node.body, env);

    if (type === "Every" && !result) return false;
    if (type === "Exists" && result) return true;
    if (type === "Count" && result) count++;
  }

  if (type === "Every") return true;
  if (type === "Exists") return false;
  return count;
}

export const NODE_EVALUATORS: NodeEvaluatorRegistry = {
  Const: (node) => node.value as EvalValue,

  Var: (node, env) => {
    if (!(node.name in env)) {
      throw new AstEvaluationError(`Переменная '${node.name}' не найдена в контексте.`);
    }
    return env[node.name];
  },

  GetItem: (node, env, ctx) => {
    const target =
      typeof node.target === "string" ? env[node.target] : ctx.evaluate(node.target, env);
    const rawIndex =
      typeof node.index === "object" ? ctx.evaluate(node.index as AstNode, env) : node.index;

    if (Array.isArray(target) && typeof rawIndex === "number" && target.length > 0) {
      const normalized = ((rawIndex % target.length) + target.length) % target.length;
      return target[normalized];
    }
    if (
      target != null &&
      typeof target === "object" &&
      (typeof rawIndex === "string" || typeof rawIndex === "number")
    ) {
      return (target as Record<string | number, EvalValue>)[rawIndex];
    }
    throw new AstEvaluationError("Некорректная индексация в узле GetItem", node);
  },

  GetPath: (node, env, ctx) => {
    let current: EvalValue = env[node.target];
    for (const step of node.path) {
      const key = typeof step === "object" ? ctx.evaluate(step as AstNode, env) : step;
      if (
        current == null ||
        typeof current !== "object" ||
        (typeof key !== "string" && typeof key !== "number")
      ) {
        throw new AstEvaluationError("Некорректный доступ по пути в узле GetPath", node);
      }
      current = (current as Record<string | number, EvalValue>)[key];
    }
    return current;
  },

  // --- Арифметика ---
  Add: (node: MathNode, env, ctx) => {
    return node.args
      ? node.args.reduce(
          (sum: number, arg: AstNode) => sum + asNumber(ctx.evaluate(arg, env), node),
          0,
        )
      : asNumber(ctx.evaluate(node.left, env), node) +
          asNumber(ctx.evaluate(node.right, env), node);
  },
  Sub: (node: MathNode, env, ctx) =>
    asNumber(ctx.evaluate(node.left, env), node) - asNumber(ctx.evaluate(node.right, env), node),
  Mul: (node: MathNode, env, ctx) =>
    asNumber(ctx.evaluate(node.left, env), node) * asNumber(ctx.evaluate(node.right, env), node),
  Div: (node: MathNode, env, ctx) => {
    const divisor = asNumber(ctx.evaluate(node.right, env), node);
    if (divisor === 0) {
      throw new AstEvaluationError("Деление на ноль в узле Div", node);
    }
    return Math.trunc(asNumber(ctx.evaluate(node.left, env), node) / divisor);
  },
  Mod: (node: MathNode, env, ctx) => {
    const divisor = asNumber(ctx.evaluate(node.right, env), node);
    if (divisor === 0) {
      throw new AstEvaluationError("Деление на ноль в узле Mod", node);
    }
    return asNumber(ctx.evaluate(node.left, env), node) % divisor;
  },
  Abs: (node: AbsNode, env, ctx) => Math.abs(asNumber(ctx.evaluate(node.value, env), node)),

  // --- Сравнения ---
  Equals: (node, env, ctx) =>
    ctx.evaluate((node as CompareNode).left, env) ===
    ctx.evaluate((node as CompareNode).right, env),
  NotEquals: (node, env, ctx) =>
    ctx.evaluate((node as CompareNode).left, env) !==
    ctx.evaluate((node as CompareNode).right, env),
  Greater: (node, env, ctx) =>
    asNumber(ctx.evaluate((node as CompareNode).left, env), node) >
    asNumber(ctx.evaluate((node as CompareNode).right, env), node),
  Less: (node, env, ctx) =>
    asNumber(ctx.evaluate((node as CompareNode).left, env), node) <
    asNumber(ctx.evaluate((node as CompareNode).right, env), node),
  GreaterOrEqual: (node, env, ctx) =>
    asNumber(ctx.evaluate((node as CompareNode).left, env), node) >=
    asNumber(ctx.evaluate((node as CompareNode).right, env), node),
  LessOrEqual: (node, env, ctx) =>
    asNumber(ctx.evaluate((node as CompareNode).left, env), node) <=
    asNumber(ctx.evaluate((node as CompareNode).right, env), node),

  // --- Логика ---
  And: (node: LogicNode, env, ctx) =>
    node.conditions?.every((c) => Boolean(ctx.evaluate(c, env))) ?? false,
  Or: (node: LogicNode, env, ctx) =>
    node.conditions?.some((c) => Boolean(ctx.evaluate(c, env))) ?? false,
  Not: (node: NotNode, env, ctx) => !ctx.evaluate(node.condition, env),
  Implies: (node: LogicNode, env, ctx) =>
    !node.left ||
    !ctx.evaluate(node.left, env) ||
    Boolean(node.right && ctx.evaluate(node.right, env)),

  // --- Кванторы ---
  Every: (node, env, ctx) => evaluateQuantifier("Every", node, env, ctx),
  Exists: (node, env, ctx) => evaluateQuantifier("Exists", node, env, ctx),
  Count: (node, env, ctx) => evaluateQuantifier("Count", node, env, ctx),
  ValueFrequencies: (node, env, ctx) => {
    const rawTarget =
      typeof node.target === "string" ? env[node.target] : ctx.evaluate(node.target, env);
    const target = asArray(rawTarget, node);

    const counts = new Map<string, number>();
    for (const entry of target) {
      const projected = node.axis !== undefined && Array.isArray(entry) ? entry[node.axis] : entry;
      const key =
        typeof projected === "object" && projected !== null
          ? JSON.stringify(projected)
          : String(projected);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const freqs = Array.from(counts.values());
    while (freqs.length < target.length) {
      freqs.push(0);
    }
    return freqs.sort((a, b) => a - b);
  },

  // --- Агрегация ---
  AllUnique: (node: AggregateNode, env, ctx) => {
    const rawTarget =
      typeof node.target === "string" ? env[node.target] : ctx.evaluate(node.target, env);
    const target = asArray(rawTarget, node);
    const seen = new Set<string>();
    for (const item of target) {
      const key = typeof item === "object" && item !== null ? JSON.stringify(item) : String(item);
      if (seen.has(key)) return false;
      seen.add(key);
    }
    return true;
  },
  Sum: (node: AggregateNode, env, ctx) => {
    const rawTarget =
      typeof node.target === "string" ? env[node.target] : ctx.evaluate(node.target, env);
    const target = asArray(rawTarget, node);
    return target.reduce<number>((a, b) => a + asNumber(b, node), 0);
  },
  Min: (node: AggregateNode, env, ctx) => {
    const rawTarget =
      typeof node.target === "string" ? env[node.target] : ctx.evaluate(node.target, env);
    const target = asArray(rawTarget, node).map((v) => asNumber(v, node));
    return Math.min(...target);
  },
  Max: (node: AggregateNode, env, ctx) => {
    const rawTarget =
      typeof node.target === "string" ? env[node.target] : ctx.evaluate(node.target, env);
    const target = asArray(rawTarget, node).map((v) => asNumber(v, node));
    return Math.max(...target);
  },
};

export const SET_GENERATORS: SetGeneratorRegistry = {
  NumericSet: (node) => iterators.range(node.start, node.end),

  DecartSet: (node, ctx) => {
    const dims = node.dimensions.map((d) => Array.from(ctx.generateSourceSet(d)));
    return iterators.cartesianProduct(dims);
  },

  CombinationSet: (node, ctx) => {
    const elements = Array.from(ctx.generateSourceSet(node.element));
    return iterators.combinations(elements, node.length);
  },

  PermutationSet: (node, ctx) => {
    const elements = Array.from(ctx.generateSourceSet(node.element));
    return iterators.permutations(elements, node.length ?? elements.length);
  },

  UnionSet: (node, ctx) => {
    const seen = new Set<string>();
    const unique: EvalValue[] = [];

    for (const setNode of node.sets) {
      for (const item of ctx.generateSourceSet(setNode)) {
        const key = typeof item === "object" && item !== null ? JSON.stringify(item) : String(item);
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(item);
        }
      }
    }

    return unique[Symbol.iterator]();
  },

  SubSet: (node, ctx) => {
    const elements = Array.from(ctx.generateSourceSet(node.element));
    const min = node.min_length ?? 0;
    const max = node.max_length ?? elements.length;
    return iterators.subsets(elements, min, max);
  },

  EnumerationList: (node) => (node.values as EvalValue[])[Symbol.iterator](),
};

export class AstEvaluator implements EvaluationContext {
  evaluate<K extends AstNode["type"]>(
    node: Extract<AstNode, { type: K }>,
    env: Environment,
  ): EvalValue {
    const handler = NODE_EVALUATORS[node.type] as NodeEvaluator<K> | undefined;
    if (!handler) {
      throw new AstEvaluationError(`Неподдерживаемый узел AST: ${node.type}`, node);
    }
    return handler(node, env, this);
  }

  generateSourceSet<K extends SetNode["type"]>(
    node: Extract<SetNode, { type: K }>,
  ): IterableIterator<EvalValue> {
    const generator = SET_GENERATORS[node.type] as SetGenerator<K> | undefined;
    if (!generator) {
      throw new AstEvaluationError(`Неподдерживаемый генератор множества: ${node.type}`, node);
    }
    return generator(node, this);
  }

  countValid(task: TaskAst, maxIterations = 2_500_000): { valid: number; total: number } {
    let valid = 0;
    let total = 0;

    for (const item of this.generateSourceSet(task.sourceSet)) {
      total++;
      if (total > maxIterations) {
        throw new AstEvaluationError(`Превышен лимит перебора (${maxIterations} вариантов).`);
      }
      if (this.evaluate(task.verifier, { item })) {
        valid++;
      }
    }

    return { valid, total };
  }
}
