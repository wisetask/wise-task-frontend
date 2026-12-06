export function* range(start: number, end: number): IterableIterator<number> {
  for (let i = start; i <= end; i++) {
    yield i;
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
