export function* range(start: number, end: number, step = 1): IterableIterator<number> {
  const inc = step === 0 ? 1 : step;
  if (inc > 0) {
    for (let i = start; i <= end; i += inc) {
      yield i;
    }
  } else {
    for (let i = start; i >= end; i += inc) {
      yield i;
    }
  }
}

export function* cartesianProduct<T>(arrays: T[][]): IterableIterator<T[]> {
  if (arrays.length === 0) {
    yield [];
    return;
  }
  const [first, ...rest] = arrays;
  for (const val of first) {
    for (const p of cartesianProduct(rest)) {
      yield [val, ...p];
    }
  }
}

export function* combinations<T>(arr: T[], length: number): IterableIterator<T[]> {
  if (length === 0) {
    yield [];
    return;
  }
  if (arr.length === 0) return;

  const [first, ...rest] = arr;
  for (const c of combinations(rest, length - 1)) {
    yield [first, ...c];
  }
  yield* combinations(rest, length);
}

export function* permutations<T>(arr: T[], length: number = arr.length): IterableIterator<T[]> {
  if (length === 0) {
    yield [];
    return;
  }
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of permutations(rest, length - 1)) {
      yield [arr[i], ...p];
    }
  }
}

export function* subsets<T>(arr: T[], minLen = 0, maxLen = arr.length): IterableIterator<T[]> {
  for (let i = minLen; i <= maxLen; i++) {
    yield* combinations(arr, i);
  }
}

function canonicalKey(val: unknown): string {
  if (val === null || val === undefined || typeof val !== "object") {
    return JSON.stringify(val);
  }
  if (Array.isArray(val)) {
    return `[${val.map(canonicalKey).join(",")}]`;
  }
  const rec = val as Record<string, unknown>;
  const keys = Object.keys(rec).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalKey(rec[k])}`).join(",")}}`;
}

export function* permutationsWithRepetition<T>(arr: T[]): IterableIterator<T[]> {
  const n = arr.length;
  if (n === 0) {
    yield [];
    return;
  }

  const keyToId = new Map<string, number>();
  const uniqueValues: T[] = [];
  const items = arr.map((val) => {
    const key = canonicalKey(val);
    let id = keyToId.get(key);
    if (id === undefined) {
      id = uniqueValues.length;
      keyToId.set(key, id);
      uniqueValues.push(val);
    }
    return { id, val };
  });

  items.sort((a, b) => a.id - b.id);
  const ids = items.map((x) => x.id);

  while (true) {
    yield ids.map((id) => uniqueValues[id]);

    let i = n - 2;
    while (i >= 0 && ids[i] >= ids[i + 1]) {
      i--;
    }
    if (i < 0) break;

    let j = n - 1;
    while (ids[j] <= ids[i]) {
      j--;
    }
    [ids[i], ids[j]] = [ids[j], ids[i]];

    let left = i + 1;
    let right = n - 1;
    while (left < right) {
      [ids[left], ids[right]] = [ids[right], ids[left]];
      left++;
      right--;
    }
  }
}

export function applySubstitution<T>(tuple: T[], perm1Based: readonly number[]): T[] {
  const len = tuple.length;
  const out = new Array<T>(len);
  for (let i = 0; i < len; i++) {
    const idx = perm1Based[i];
    const normalized = (((idx - 1) % len) + len) % len;
    out[i] = tuple[normalized];
  }
  return out;
}

export function generateSubstitutionGroup(
  dimension: number,
  basis?: readonly (readonly number[])[],
): number[][] {
  const identity = Array.from({ length: dimension }, (_, i) => i + 1);
  if (!basis || basis.length === 0) {
    return [identity];
  }

  const seen = new Set<string>();
  const group: number[][] = [];
  const queue: number[][] = [identity];
  seen.add(identity.join(","));

  while (queue.length > 0) {
    const current = queue.shift()!;
    group.push(current);

    for (const gen of basis) {
      if (gen.length !== dimension) continue;
      const next = applySubstitution(current, gen);
      const key = next.join(",");
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }
  }

  return group;
}

export function* distinctBySubstitutions<T>(
  source: Iterable<T[]>,
  dimension: number,
  basis?: readonly (readonly number[])[],
): IterableIterator<T[]> {
  const group = generateSubstitutionGroup(dimension, basis);
  const seenOrbits = new Set<string>();

  for (const tuple of source) {
    const currentKey = canonicalKey(tuple);
    if (seenOrbits.has(currentKey)) {
      continue;
    }
    for (const perm of group) {
      const transformed = applySubstitution(tuple, perm);
      seenOrbits.add(canonicalKey(transformed));
    }
    yield tuple;
  }
}
