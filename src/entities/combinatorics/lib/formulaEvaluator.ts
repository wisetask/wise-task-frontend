function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`Факториал определён только для целых n ≥ 0 (получено ${n})`);
  }
  if (n > 170) {
    throw new Error(`Слишком большой факториал: ${n}!`);
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function arrangements(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0) {
    throw new Error(`Некорректные аргументы A(${n}, ${k})`);
  }
  if (k > n) return 0;
  let res = 1;
  for (let i = 0; i < k; i++) res *= n - i;
  return res;
}

function combinations(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0) {
    throw new Error(`Некорректные аргументы C(${n}, ${k})`);
  }
  if (k > n) return 0;
  const m = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= m; i++) {
    res = (res * (n - i + 1)) / i;
  }
  return Math.round(res);
}

export function evaluateCombFormula(raw: string): number {
  const tokens: string[] = [];
  const regex = /\d+(?:\.\d+)?|[CAca]|[+\-*/^!(),;]/g;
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

  function parseExpr(): number {
    let val = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      val = op === "+" ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parsePower();
    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parsePower();
      if (op === "/") {
        if (right === 0) throw new Error("Деление на ноль");
        val = val / right;
      } else {
        val = val * right;
      }
    }
    return val;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === "^") {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === "-") {
      consume();
      return -parseUnary();
    }
    if (peek() === "+") {
      consume();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek() === "!") {
      consume();
      val = factorial(val);
    }
    return val;
  }

  function parsePrimary(): number {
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
      const n = parseExpr();
      const sep = consume();
      if (sep !== "," && sep !== ";") {
        throw new Error(`Внутри ${fn}(n, k) ожидается ',' или ';'`);
      }
      const k = parseExpr();
      if (consume() !== ")") {
        throw new Error(`Не закрыта скобка у ${fn}(n, k)`);
      }
      return fn === "C" ? combinations(n, k) : arrangements(n, k);
    }

    if (/^\d/.test(tok)) {
      consume();
      return Number(tok);
    }

    throw new Error(`Неожиданный токен: '${tok}'`);
  }

  const result = parseExpr();
  if (pos < tokens.length) {
    throw new Error(`Лишний символ: '${tokens[pos]}'`);
  }
  if (!Number.isFinite(result)) {
    throw new Error("Результат не является конечным числом");
  }
  return result;
}
