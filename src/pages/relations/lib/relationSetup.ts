import {
  generateRelation,
  MAX_SIZE,
  maxPairs,
  MIN_SIZE,
  minPairs,
  type Matrix,
  type RelationKind,
} from "@/entities/relation";
import type { UiSelectOption } from "@/shared/ui";

export const DEFAULT_KIND: RelationKind = "any";
export const DEFAULT_SIZE = 5;
export const DEFAULT_PAIRS = 7;
export const GENERATE_ATTEMPTS = 5;

export const KIND_OPTIONS: UiSelectOption[] = [
  { value: "any", label: "Любое" },
  { value: "symmetric", label: "Симметричное" },
  { value: "antisymmetric", label: "Антисимметричное" },
  { value: "asymmetric", label: "Асимметричное" },
];

export interface GeneratedRelation {
  matrix: Matrix;
  kind: RelationKind;
  size: number;
  pairs: number;
}

export function toRelationKind(value: string): RelationKind {
  if (value === "symmetric" || value === "antisymmetric" || value === "asymmetric") {
    return value;
  }
  return "any";
}

export function kindDescription(kind: RelationKind): string {
  if (kind === "symmetric") {
    return "Симметричное: ∀a, b ∈ A: (a, b) ∈ R ⇒ (b, a) ∈ R. Пары (a, b) и (b, a) на графе рисуются одним ребром.";
  }
  if (kind === "antisymmetric") {
    return "Антисимметричное: ∀a, b ∈ A: (a, b) ∈ R ∧ (b, a) ∈ R ⇒ a = b.";
  }
  if (kind === "asymmetric") {
    return "Асимметричное: ∀a, b ∈ A: (a, b) ∈ R ⇒ (b, a) ∉ R. В частности, (a, a) ∉ R.";
  }
  return "Произвольное: R ⊆ A × A.";
}

export function sizeOptions(): UiSelectOption[] {
  const options: UiSelectOption[] = [];
  for (let size = MIN_SIZE; size <= MAX_SIZE; size++) {
    options.push({ value: String(size), label: String(size) });
  }
  return options;
}

export function pairsOptions(size: number, kind: RelationKind): UiSelectOption[] {
  const options: UiSelectOption[] = [];
  for (let pairs = minPairs(size); pairs <= maxPairs(size, kind); pairs++) {
    options.push({ value: String(pairs), label: String(pairs) });
  }
  return options;
}

export function clampPairs(pairs: number, size: number, kind: RelationKind): number {
  const lowest = minPairs(size);
  const highest = maxPairs(size, kind);
  if (pairs < lowest) {
    return lowest;
  }
  if (pairs > highest) {
    return highest;
  }
  return pairs;
}

export function defaultRelation(): Matrix {
  const generated = generateRelation(DEFAULT_SIZE, DEFAULT_PAIRS, DEFAULT_KIND);
  if (generated !== null) {
    return generated;
  }
  const matrix: Matrix = [];
  for (let i = 0; i < DEFAULT_SIZE; i++) {
    const row: number[] = [];
    for (let j = 0; j < DEFAULT_SIZE; j++) {
      row.push(j === (i + 1) % DEFAULT_SIZE ? 1 : 0);
    }
    matrix.push(row);
  }
  return matrix;
}

export type RelationGenerator = (size: number, pairs: number, kind: RelationKind) => Matrix | null;

export function generateWithRetries(
  size: number,
  pairs: number,
  kind: RelationKind,
  attempts: number = GENERATE_ATTEMPTS,
  generate: RelationGenerator = generateRelation,
): Matrix | null {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const matrix = generate(size, pairs, kind);
    if (matrix !== null) {
      return matrix;
    }
  }
  return null;
}
