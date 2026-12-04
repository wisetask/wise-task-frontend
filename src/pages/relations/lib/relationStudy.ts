import {
  isAntisymmetric,
  isReflexive,
  isSymmetric,
  isTransitive,
  type Matrix,
  type MultiplyKind,
} from "@/entities/relation";
import { MAX_POWER, MIN_POWER, powerTitle } from "./relationText";

export type StepState = "done" | "current" | "open" | "locked";

export interface PowerStep {
  exponent: number;
  title: string;
  state: StepState;
}

export interface MultiplyRule {
  meaning: string;
  formula: string;
}

export type PropertyId = "reflexive" | "symmetric" | "antisymmetric" | "transitive";

export type Guess = "yes" | "no" | "";

export type Grade = "right" | "wrong" | "empty";

export interface PropertyInfo {
  id: PropertyId;
  title: string;
  rule: string;
}

export const PROPERTIES: PropertyInfo[] = [
  { id: "reflexive", title: "Рефлексивное", rule: "∀a ∈ A: (a, a) ∈ R" },
  { id: "symmetric", title: "Симметричное", rule: "∀a, b ∈ A: (a, b) ∈ R ⇒ (b, a) ∈ R" },
  {
    id: "antisymmetric",
    title: "Антисимметричное",
    rule: "∀a, b ∈ A: (a, b) ∈ R ∧ (b, a) ∈ R ⇒ a = b",
  },
  {
    id: "transitive",
    title: "Транзитивное",
    rule: "∀a, b, c ∈ A: (a, b) ∈ R ∧ (b, c) ∈ R ⇒ (a, c) ∈ R",
  },
];

export function operandTitle(exponent: number): string {
  if (exponent - 1 <= 1) {
    return "A";
  }
  return powerTitle(exponent - 1);
}

export function multiplyRule(kind: MultiplyKind, exponent: number): MultiplyRule {
  const left = operandTitle(exponent);
  const result = powerTitle(exponent);
  if (kind === "logical") {
    return {
      meaning: "1, если существует хотя бы один путь длины " + exponent + " из i в j, иначе 0.",
      formula: result + "(i, j) = ⋁ₖ (" + left + "(i, k) ∧ A(k, j))",
    };
  }
  if (kind === "tropical") {
    return {
      meaning: "наибольший вес пути длины " + exponent + " из i в j; 0, если такого пути нет.",
      formula:
        result +
        "(i, j) = maxₖ (" +
        left +
        "(i, k) + A(k, j)) — максимум по всем k, где обе клетки не 0",
    };
  }
  return {
    meaning: "число различных путей длины " + exponent + " из i в j.",
    formula: result + "(i, j) = Σₖ " + left + "(i, k) · A(k, j)",
  };
}

export function cellRecipe(row: number, col: number, exponent: number): string {
  return (
    "Клетка (" +
    (row + 1) +
    ", " +
    (col + 1) +
    "): строка " +
    (row + 1) +
    " из " +
    operandTitle(exponent) +
    " и столбец " +
    (col + 1) +
    " из A."
  );
}

export function canSolve(exponent: number, solved: number[]): boolean {
  return exponent <= MIN_POWER || solved.includes(exponent - 1);
}

export function powerSteps(current: number, solved: number[]): PowerStep[] {
  const steps: PowerStep[] = [];
  for (let exponent = MIN_POWER; exponent <= MAX_POWER; exponent++) {
    let state: StepState = "open";
    if (solved.includes(exponent)) {
      state = "done";
    } else if (!canSolve(exponent, solved)) {
      state = "locked";
    }
    if (exponent === current) {
      state = state === "done" ? "done" : "current";
    }
    steps.push({ exponent: exponent, title: powerTitle(exponent), state: state });
  }
  return steps;
}

export function propertyHolds(matrix: Matrix, id: PropertyId): boolean {
  if (id === "reflexive") {
    return isReflexive(matrix);
  }
  if (id === "symmetric") {
    return isSymmetric(matrix);
  }
  if (id === "antisymmetric") {
    return isAntisymmetric(matrix);
  }
  return isTransitive(matrix);
}

export function emptyGuesses(): Record<PropertyId, Guess> {
  return { reflexive: "", symmetric: "", antisymmetric: "", transitive: "" };
}

export function gradeGuesses(
  matrix: Matrix,
  guesses: Record<PropertyId, Guess>,
): Record<PropertyId, Grade> {
  const grades: Record<PropertyId, Grade> = {
    reflexive: "empty",
    symmetric: "empty",
    antisymmetric: "empty",
    transitive: "empty",
  };
  for (const property of PROPERTIES) {
    const guess = guesses[property.id];
    if (guess === "") {
      continue;
    }
    const holds = propertyHolds(matrix, property.id);
    grades[property.id] = (guess === "yes") === holds ? "right" : "wrong";
  }
  return grades;
}

export function gradesText(grades: Record<PropertyId, Grade>): string {
  let right = 0;
  let wrong = 0;
  let empty = 0;
  for (const property of PROPERTIES) {
    if (grades[property.id] === "right") {
      right = right + 1;
    } else if (grades[property.id] === "wrong") {
      wrong = wrong + 1;
    } else {
      empty = empty + 1;
    }
  }
  if (wrong === 0 && empty === 0) {
    return "Все четыре свойства определены верно.";
  }
  let text = "Верно: " + right + " из " + PROPERTIES.length + ".";
  if (empty > 0) {
    text = text + " Без ответа: " + empty + ".";
  }
  return text;
}

export function cellSize(size: number): string {
  if (size >= 8) {
    return "30px";
  }
  if (size >= 6) {
    return "34px";
  }
  return "38px";
}
