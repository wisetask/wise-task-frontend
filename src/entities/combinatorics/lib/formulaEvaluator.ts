import { Rational } from "../model/evaluator";

function factorialBig(n: bigint): bigint {
  if (n < 0n) {
    throw new Error(`Факториал определён только для целых n ≥ 0 (получено ${n})`);
  }
  if (n > 170n) {
    throw new Error(`Слишком большой факториал: ${n}!`);
  }
  let res = 1n;
  for (let i = 2n; i <= n; i++) res *= i;
  return res;
}

function arrangementsBig(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n) {
    throw new Error(`Некорректные аргументы A(${n}, ${k})`);
  }
  if (k > n) return 0n;
  let res = 1n;
  for (let i = 0n; i < k; i++) res *= n - i;
  return res;
}

function combinationsBig(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n) {
    throw new Error(`Некорректные аргументы C(${n}, ${k})`);
  }
  if (k > n) return 0n;
  const m = k < n - k ? k : n - k;
  let res = 1n;
  for (let i = 1n; i <= m; i++) {
    res = (res * (n - i + 1n)) / i;
  }
  return res;
}

function toExactInt(r: Rational, context: string): bigint {
  if (r.denominator !== 1n) {
    throw new Error(
      `В ${context} ожидалось целое число, получена дробь ${r.toFraction().formatted}`,
    );
  }
  return r.numerator;
}

export function evaluateCombRational(raw: string): Rational {
  const tokens: string[] = [];
  const regex = /\d+|[CAca]|[+\-*/^!(),]/g;
  let match: RegExpExecArray | null;
  let matchedLength = 0;

  const stripped = raw.replace(/\s+/g, "");
  if (!stripped) {
    throw new Error("Пустое выражение");
  }

  while ((match = regex.exec(stripped)) !== null) {
    tokens.push(match[0]);
    matchedLength += match[0].length;
  }

  if (matchedLength !== stripped.length) {
    throw new Error("Недопустимые символы в выражении");
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(): Rational {
    let val = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      val =
        op === "+"
          ? new Rational(
              val.numerator * right.denominator + right.numerator * val.denominator,
              val.denominator * right.denominator,
            )
          : new Rational(
              val.numerator * right.denominator - right.numerator * val.denominator,
              val.denominator * right.denominator,
            );
    }
    return val;
  }

  function parseTerm(): Rational {
    let val = parsePower();
    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parsePower();
      if (op === "/") {
        if (right.numerator === 0n) throw new Error("Деление на ноль");
        val = val.divide(right);
      } else {
        val = new Rational(val.numerator * right.numerator, val.denominator * right.denominator);
      }
    }
    return val;
  }

  function parsePower(): Rational {
    const base = parseUnary();
    if (peek() === "^") {
      consume();
      const exp = toExactInt(parsePower(), "показателе степени");
      if (exp < 0n) {
        const absExp = Number(-exp);
        return new Rational(base.denominator ** BigInt(absExp), base.numerator ** BigInt(absExp));
      }
      const p = BigInt(Number(exp));
      return new Rational(base.numerator ** p, base.denominator ** p);
    }
    return base;
  }

  function parseUnary(): Rational {
    if (peek() === "-") {
      consume();
      const u = parseUnary();
      return new Rational(-u.numerator, u.denominator);
    }
    if (peek() === "+") {
      consume();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): Rational {
    let val = parsePrimary();
    while (peek() === "!") {
      consume();
      const n = toExactInt(val, "факториале");
      val = new Rational(factorialBig(n));
    }
    return val;
  }

  function parsePrimary(): Rational {
    const tok = peek();
    if (!tok) {
      throw new Error("Неожиданный конец выражения");
    }

    if (tok === "(") {
      consume();
      const val = parseExpr();
      if (consume() !== ")") {
        throw new Error("Не закрыта скобка");
      }
      return val;
    }

    if (tok === "C" || tok === "c" || tok === "A" || tok === "a") {
      const fn = consume().toUpperCase();
      if (consume() !== "(") {
        throw new Error(`После ${fn} ожидается '('`);
      }
      const n = toExactInt(parseExpr(), `${fn}(n, k)`);
      const sep = consume();
      if (sep !== ",") {
        throw new Error(`Внутри ${fn}(n, k) ожидается ','`);
      }
      const k = toExactInt(parseExpr(), `${fn}(n, k)`);
      if (consume() !== ")") {
        throw new Error(`Не закрыта скобка у ${fn}(n, k)`);
      }
      const res = fn === "C" ? combinationsBig(n, k) : arrangementsBig(n, k);
      return new Rational(res);
    }

    if (/^\d+$/.test(tok)) {
      consume();
      return new Rational(BigInt(tok));
    }

    throw new Error(`Неожиданный токен: '${tok}'`);
  }

  const result = parseExpr();
  if (pos < tokens.length) {
    throw new Error(`Лишний символ: '${tokens[pos]}'`);
  }
  return result;
}

export function evaluateCombFormula(raw: string): number {
  const rat = evaluateCombRational(raw);
  return Number(rat.numerator) / Number(rat.denominator);
}

export function parseCombUserAnswer(raw: string): Rational[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Введите ответ");
  }
  if (trimmed.toLowerCase() === "empty") {
    return [];
  }
  const parts = trimmed.split(";").map((p) => p.trim());
  if (parts.some((p) => p === "")) {
    throw new Error("Уберите лишнюю точку с запятой ';'");
  }
  return parts.map((part) => evaluateCombRational(part));
}
