import * as iterators from "../lib/mathIterators";
import { AstEvaluationError } from "./errors";
import type {
  AbsNode,
  AggregateNode,
  AstNode,
  CompareNode,
  LikeNode,
  LogicNode,
  MathNode,
  NegateNode,
  NotNode,
  ParityNode,
  SetNode,
  TaskAst,
  ToDigitNode,
} from "./types";

export const JAVA_INTEGER_MAX_VALUE = 2_147_483_647;
export const DEFAULT_MAX_ITERATIONS = 80_000_000;

export type EvalValue =
  number | boolean | string | null | undefined | EvalValue[] | { [key: string]: EvalValue };

export type Environment = Record<string, EvalValue>;

export interface EvaluationContext {
  evaluate(node: AstNode, env: Environment): EvalValue;
  generateSourceSet(node: SetNode): IterableIterator<EvalValue>;
}

export interface RationalFraction {
  numerator: string;
  denominator: string;
  formatted: string;
}

export interface TaskSolveOutput {
  valid: number;
  total: number;
  fraction?: RationalFraction;
  listValues?: number[];
  foundIndex?: number;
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

function bigIntGcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export class Rational {
  readonly numerator: bigint;
  readonly denominator: bigint;

  constructor(numerator: bigint | number, denominator: bigint | number = 1n) {
    let num = typeof numerator === "bigint" ? numerator : BigInt(Math.trunc(numerator));
    let den = typeof denominator === "bigint" ? denominator : BigInt(Math.trunc(denominator));
    if (den === 0n) {
      throw new AstEvaluationError("Знаменатель дроби не может быть равен нулю.");
    }
    if (den < 0n) {
      num = -num;
      den = -den;
    }
    const g = bigIntGcd(num, den);
    this.numerator = num / g;
    this.denominator = den / g;
  }

  divide(other: Rational): Rational {
    if (other.numerator === 0n) {
      throw new AstEvaluationError("Деление на ноль при нормализации результата.");
    }
    return new Rational(this.numerator * other.denominator, this.denominator * other.numerator);
  }

  toFraction(): RationalFraction {
    return {
      numerator: this.numerator.toString(),
      denominator: this.denominator.toString(),
      formatted:
        this.denominator === 1n
          ? this.numerator.toString()
          : `${this.numerator.toString()}/${this.denominator.toString()}`,
    };
  }
}

function asNumber(val: EvalValue, node?: AstNode): number {
  if (typeof val === "number") return val;
  if (typeof val === "boolean") return val ? 1 : 0;
  throw new AstEvaluationError(`Ожидалось число, получено: ${typeof val}`, node);
}

function asArray(val: EvalValue, node?: AstNode): EvalValue[] {
  if (Array.isArray(val)) return val;
  throw new AstEvaluationError(`Ожидался массив, получено: ${typeof val}`, node);
}

function deepEqual(a: EvalValue, b: EvalValue): boolean {
  if (a === b) return true;
  if (typeof a === "boolean" && typeof b === "number") return (a ? 1 : 0) === b;
  if (typeof a === "number" && typeof b === "boolean") return a === (b ? 1 : 0);
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  return false;
}

function canonicalSortKey(val: EvalValue): string {
  if (val === null || val === undefined || typeof val !== "object") {
    return typeof val === "number" ? `n:${String(val).padStart(20, "0")}` : `s:${String(val)}`;
  }
  if (Array.isArray(val)) {
    return `a:[${val.map(canonicalSortKey).join(",")}]`;
  }
  return `o:${JSON.stringify(val)}`;
}

export function computeToDigit(val: EvalValue, node?: AstNode): number {
  if (!Array.isArray(val)) {
    return asNumber(val, node);
  }
  let res = 0;
  let power = 1;
  for (let i = val.length - 1; i >= 0; i--) {
    res += power * asNumber(val[i], node);
    power *= 10;
  }
  return res;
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
  const step =
    node.range.step === undefined
      ? 1
      : typeof node.range.step === "object"
        ? asNumber(ctx.evaluate(node.range.step, env), node)
        : node.range.step;

  let count = 0;
  for (const val of iterators.range(start, end, step)) {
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

  Tuple: (node, env, ctx) => node.elements.map((el) => ctx.evaluate(el, env)),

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
  Sub: (node: MathNode, env, ctx) => {
    if (node.args && node.args.length > 0) {
      if (node.args.length === 1) {
        return -asNumber(ctx.evaluate(node.args[0], env), node);
      }
      return node.args
        .slice(1)
        .reduce(
          (acc: number, arg: AstNode) => acc - asNumber(ctx.evaluate(arg, env), node),
          asNumber(ctx.evaluate(node.args[0], env), node),
        );
    }
    return (
      asNumber(ctx.evaluate(node.left, env), node) - asNumber(ctx.evaluate(node.right, env), node)
    );
  },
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
    // В оригинальном Java Mod.java при base == 0 возвращается Integer.MAX_VALUE
    if (divisor === 0) {
      return JAVA_INTEGER_MAX_VALUE;
    }
    return asNumber(ctx.evaluate(node.left, env), node) % divisor;
  },
  Negate: (node: NegateNode, env, ctx) => -asNumber(ctx.evaluate(node.value, env), node),
  Abs: (node: AbsNode, env, ctx) => Math.abs(asNumber(ctx.evaluate(node.value, env), node)),

  // --- Чётность ---
  Even: (node: ParityNode, env, ctx) => {
    const val =
      node.target === undefined
        ? env.item
        : typeof node.target === "string"
          ? env[node.target]
          : ctx.evaluate(node.target, env);
    return asNumber(val, node) % 2 === 0;
  },
  Odd: (node: ParityNode, env, ctx) => {
    const val =
      node.target === undefined
        ? env.item
        : typeof node.target === "string"
          ? env[node.target]
          : ctx.evaluate(node.target, env);
    return Math.abs(asNumber(val, node) % 2) === 1;
  },

  // --- Сравнения ---
  Equals: (node, env, ctx) =>
    deepEqual(
      ctx.evaluate((node as CompareNode).left, env),
      ctx.evaluate((node as CompareNode).right, env),
    ),
  NotEquals: (node, env, ctx) =>
    !deepEqual(
      ctx.evaluate((node as CompareNode).left, env),
      ctx.evaluate((node as CompareNode).right, env),
    ),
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

  // --- Кванторы и частоты ---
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

  // --- Агрегация и операции над кортежами ---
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
  Like: (node: LikeNode, env, ctx) => {
    const leftArr = asArray(ctx.evaluate(node.left, env), node);
    const rightArr = asArray(ctx.evaluate(node.right, env), node);
    if (leftArr.length !== rightArr.length) return false;

    const sortedA = [...leftArr].sort((a, b) =>
      canonicalSortKey(a).localeCompare(canonicalSortKey(b)),
    );
    const sortedB = [...rightArr].sort((a, b) =>
      canonicalSortKey(a).localeCompare(canonicalSortKey(b)),
    );

    for (let i = 0; i < sortedA.length; i++) {
      if (!deepEqual(sortedA[i], sortedB[i])) return false;
    }
    return true;
  },
  ToDigit: (node: ToDigitNode, env, ctx) => {
    const rawTarget =
      typeof node.target === "string" ? env[node.target] : ctx.evaluate(node.target, env);
    return computeToDigit(rawTarget, node);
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

  PermutationWithRepetitionSet: (node, ctx) => {
    const elements = Array.from(ctx.generateSourceSet(node.element));
    return iterators.permutationsWithRepetition(elements);
  },

  DistinctSet: (node, ctx) => {
    const tuples = Array.from(ctx.generateSourceSet(node.element)).map((item) =>
      Array.isArray(item) ? item : [item],
    );
    const dim = tuples[0]?.length ?? 0;
    return iterators.distinctBySubstitutions(tuples, dim, node.substitutions);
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

function parseNormalizeRational(raw: number | string): Rational {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw === 0) {
      throw new AstEvaluationError(`Некорректный делитель normalize: ${raw}`);
    }
    return new Rational(BigInt(Math.round(raw)));
  }
  const trimmed = raw.trim();
  const slashIdx = trimmed.indexOf("/");
  if (slashIdx !== -1) {
    const num = BigInt(trimmed.slice(0, slashIdx).trim());
    const den = BigInt(trimmed.slice(slashIdx + 1).trim());
    return new Rational(num, den);
  }
  return new Rational(BigInt(trimmed));
}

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

  countValid(
    task: TaskAst,
    maxIterations = DEFAULT_MAX_ITERATIONS,
  ): { valid: number; total: number } {
    const res = this.solve(task, undefined, maxIterations);
    return { valid: res.valid, total: res.total };
  }

  solve(
    task: TaskAst,
    runtimeParams?: Record<string, number | string>,
    maxIterations = DEFAULT_MAX_ITERATIONS,
  ): TaskSolveOutput {
    const baseEnv: Environment = {
      ...(task.params ?? {}),
      ...(runtimeParams ?? {}),
    };

    const mode = task.verifierOptions?.mode ?? "count";

    if (mode === "answer") {
      const rawAns = this.evaluate(task.verifier, baseEnv);
      const numAns = asNumber(rawAns, task.verifier);
      let fraction = new Rational(BigInt(Math.trunc(numAns))).toFraction();
      if (task.verifierOptions?.normalize !== undefined) {
        const norm = parseNormalizeRational(task.verifierOptions.normalize);
        fraction = new Rational(BigInt(Math.trunc(numAns))).divide(norm).toFraction();
      }
      return { valid: numAns, total: 1, fraction };
    }

    let valid = 0;
    let total = 0;
    const listValues: number[] = [];
    let foundIndex: number | undefined;
    const targetElem = task.verifierOptions?.indexingElement as EvalValue;

    for (const item of this.generateSourceSet(task.sourceSet)) {
      total++;
      if (total > maxIterations) {
        throw new AstEvaluationError(`Превышен лимит перебора (${maxIterations} вариантов).`);
      }

      const env: Environment = { ...baseEnv, item };
      if (this.evaluate(task.verifier, env)) {
        valid++;
        if (mode === "list") {
          listValues.push(computeToDigit(item));
        } else if (mode === "index" && foundIndex === undefined) {
          if (deepEqual(item, targetElem)) {
            foundIndex = valid; // 1-based порядковый номер (IndexVerifier.java)
          }
        }
      }
    }

    let fraction: RationalFraction | undefined;
    if (task.verifierOptions?.normalize !== undefined) {
      const norm = parseNormalizeRational(task.verifierOptions.normalize);
      fraction = new Rational(BigInt(valid)).divide(norm).toFraction();
    } else {
      fraction = new Rational(BigInt(valid)).toFraction();
    }

    return {
      valid,
      total,
      fraction,
      ...(mode === "list" ? { listValues } : {}),
      ...(mode === "index" ? { foundIndex } : {}),
    };
  }
}
