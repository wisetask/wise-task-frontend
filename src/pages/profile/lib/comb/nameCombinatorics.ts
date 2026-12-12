export interface OrbitPoint {
  x: number;
  y: number;
}

export const MIN_ORBIT = 5;
export const MAX_ORBIT = 12;

export function orbitSize(firstName: string): number {
  const letters = Array.from(firstName.trim()).length;
  return Math.min(Math.max(letters, MIN_ORBIT), MAX_ORBIT);
}

export function orbitLetters(firstName: string, size: number): string[] {
  const letters = Array.from(firstName.trim().toUpperCase());
  const result: string[] = [];
  for (let i = 0; i < size; i++) {
    result.push(i < letters.length ? letters[i] : "·");
  }
  return result;
}

export function orbitPositions(size: number, center: OrbitPoint, radius: number): OrbitPoint[] {
  const points: OrbitPoint[] = [];
  for (let i = 0; i < size; i++) {
    const angle = (i / size) * Math.PI * 2 - Math.PI / 2;
    points.push({
      x: Math.round((center.x + Math.cos(angle) * radius) * 10) / 10,
      y: Math.round((center.y + Math.sin(angle) * radius) * 10) / 10,
    });
  }
  return points;
}

export function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

export function arrangements(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let res = 1;
  for (let i = 0; i < k; i++) {
    res *= n - i;
  }
  return res;
}

export function uniqueAnagramsCount(letters: readonly string[]): number {
  const freq = new Map<string, number>();
  for (const ch of letters) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let denom = 1;
  for (const count of freq.values()) {
    denom *= factorial(count);
  }
  return Math.round(factorial(letters.length) / denom);
}

export function findDuplicatePair(letters: readonly string[]): number[] {
  const seen = new Map<string, number>();
  for (let i = 0; i < letters.length; i++) {
    const ch = letters[i];
    if (ch === "·") continue;
    const prev = seen.get(ch);
    if (prev !== undefined) {
      return [prev, i];
    }
    seen.set(ch, i);
  }
  return [];
}

export function generateDerangement(n: number, seed: number): number[] {
  if (n <= 1) return [0];

  let state = (seed >>> 0) % 2147483647;
  if (state <= 0) state = 1;
  const nextRand = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };

  const perm = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * i); // строго j < i
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  return perm;
}

export function sampleOrderedIndices(n: number, k: number, seed: number): number[] {
  let state = (seed >>> 0) % 2147483647;
  if (state <= 0) state = 1;
  const nextRand = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };

  const pool = Array.from({ length: n }, (_, i) => i);
  const count = Math.min(k, n);
  const picked: number[] = [];
  for (let i = 0; i < count; i++) {
    const idx = i + Math.floor(nextRand() * (n - i));
    [pool[i], pool[idx]] = [pool[idx], pool[i]];
    picked.push(pool[i]);
  }
  return picked;
}

function formatInt(value: number): string {
  return value.toLocaleString("ru-RU");
}

function anagramsWord(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return "анаграмм";
  if (last === 1) return "анаграмму";
  if (last >= 2 && last <= 4) return "анаграммы";
  return "анаграмм";
}

export function combFarewellFact(size: number): string {
  return `Все ${formatInt(factorial(size))} перестановок закрыты. До встречи!`;
}

export function combNameFacts(firstName: string, size: number): string[] {
  const cleanName = firstName.trim();
  const realLetters = Array.from(cleanName.toUpperCase());
  const effectiveLetters = realLetters.length > 0 ? realLetters : orbitLetters("", size);

  const anagrams = uniqueAnagramsCount(effectiveLetters);
  const distinctCount = new Set(effectiveLetters).size;
  const subsets = 1 << size;
  const k = Math.min(3, size);
  const arrCount = arrangements(size, k);

  const fact1 =
    cleanName.length >= 2
      ? `Из букв имени «${cleanName}» выходит ${formatInt(anagrams)} ${anagramsWord(anagrams)}`
      : `Из ${size} символов можно составить ${formatInt(factorial(size))} перестановок`;

  const fact2 = `Из ${size} позиций можно выбрать 2^${size} = ${formatInt(subsets)} подмножеств`;

  const fact3 = `Упорядочить ${k} буквы из ${size} можно A(${size}, ${k}) = ${formatInt(arrCount)} способами`;

  const fact4 =
    distinctCount < effectiveLetters.length
      ? `${effectiveLetters.length} букв и ${distinctCount} уникальных — принцип Дирихле в действии`
      : `Все ${effectiveLetters.length} букв разные — ровно ${formatInt(factorial(effectiveLetters.length))} перестановок`;

  return [fact1, fact2, fact3, fact4];
}
