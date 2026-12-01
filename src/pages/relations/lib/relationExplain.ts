import { MAX_SIZE, MIN_SIZE, type Matrix, type MultiplyKind } from "@/entities/relation";
import type { CellMark, CellPosition } from "@/widgets/relation-matrix";
import type { PropertyId } from "./relationStudy";

export interface Violation {
  property: PropertyId;
  present: CellPosition[];
  missing: CellPosition[];
  text: string;
}

export interface Term {
  k: number;
  left: number;
  right: number;
  active: boolean;
  text: string;
}

export interface ParsedPairs {
  matrix: Matrix | null;
  error: string;
}

function pairText(row: number, col: number): string {
  return "(" + (row + 1) + ", " + (col + 1) + ")";
}

function reflexiveViolation(matrix: Matrix): Violation | null {
  for (let i = 0; i < matrix.length; i++) {
    if (matrix[i][i] === 0) {
      return {
        property: "reflexive",
        present: [],
        missing: [{ row: i, col: i }],
        text: "Нет петли " + pairText(i, i) + ".",
      };
    }
  }
  return null;
}

function symmetricViolation(matrix: Matrix): Violation | null {
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix.length; j++) {
      if (matrix[i][j] !== 0 && matrix[j][i] === 0) {
        return {
          property: "symmetric",
          present: [{ row: i, col: j }],
          missing: [{ row: j, col: i }],
          text: "Пара " + pairText(i, j) + " есть, а " + pairText(j, i) + " нет.",
        };
      }
    }
  }
  return null;
}

function antisymmetricViolation(matrix: Matrix): Violation | null {
  for (let i = 0; i < matrix.length; i++) {
    for (let j = i + 1; j < matrix.length; j++) {
      if (matrix[i][j] !== 0 && matrix[j][i] !== 0) {
        return {
          property: "antisymmetric",
          present: [
            { row: i, col: j },
            { row: j, col: i },
          ],
          missing: [],
          text:
            "Есть и " +
            pairText(i, j) +
            ", и " +
            pairText(j, i) +
            ", хотя " +
            (i + 1) +
            " ≠ " +
            (j + 1) +
            ".",
        };
      }
    }
  }
  return null;
}

function transitiveViolation(matrix: Matrix): Violation | null {
  const size = matrix.length;
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      if (matrix[i][j] === 0) {
        continue;
      }
      for (let k = 0; k < size; k++) {
        if (matrix[j][k] !== 0 && matrix[i][k] === 0) {
          return {
            property: "transitive",
            present: [
              { row: i, col: j },
              { row: j, col: k },
            ],
            missing: [{ row: i, col: k }],
            text:
              "Есть " + pairText(i, j) + " и " + pairText(j, k) + ", а " + pairText(i, k) + " нет.",
          };
        }
      }
    }
  }
  return null;
}

export function findViolation(matrix: Matrix, property: PropertyId): Violation | null {
  if (property === "reflexive") {
    return reflexiveViolation(matrix);
  }
  if (property === "symmetric") {
    return symmetricViolation(matrix);
  }
  if (property === "antisymmetric") {
    return antisymmetricViolation(matrix);
  }
  return transitiveViolation(matrix);
}

export function violationMarks(violation: Violation | null): CellMark[] {
  const marks: CellMark[] = [];
  if (violation === null) {
    return marks;
  }
  for (const cell of violation.present) {
    marks.push({ row: cell.row, col: cell.col, kind: "present" });
  }
  for (const cell of violation.missing) {
    marks.push({ row: cell.row, col: cell.col, kind: "missing" });
  }
  return marks;
}

export function violationVertices(violation: Violation | null): number[] {
  const vertices: number[] = [];
  if (violation === null) {
    return vertices;
  }
  const cells = violation.present.concat(violation.missing);
  for (const cell of cells) {
    if (!vertices.includes(cell.row)) {
      vertices.push(cell.row);
    }
    if (!vertices.includes(cell.col)) {
      vertices.push(cell.col);
    }
  }
  return vertices;
}

function termText(left: number, right: number, kind: MultiplyKind): string {
  if (kind === "logical") {
    return left + " ∧ " + right;
  }
  if (kind === "tropical") {
    return left + " + " + right;
  }
  return left + " · " + right;
}

export function cellTerms(
  operand: Matrix,
  base: Matrix,
  row: number,
  col: number,
  kind: MultiplyKind,
): Term[] {
  const terms: Term[] = [];
  for (let k = 0; k < base.length; k++) {
    const left = operand[row][k];
    const right = base[k][col];
    terms.push({
      k: k,
      left: left,
      right: right,
      active: left !== 0 && right !== 0,
      text: termText(left, right, kind),
    });
  }
  return terms;
}

export function combineText(kind: MultiplyKind): string {
  if (kind === "logical") {
    return "хотя бы одно слагаемое 1";
  }
  if (kind === "tropical") {
    return "максимум среди подсвеченных";
  }
  return "сумма всех слагаемых";
}

export function freshMarks(before: Matrix, after: Matrix): CellMark[] {
  const marks: CellMark[] = [];
  for (let i = 0; i < after.length; i++) {
    for (let j = 0; j < after.length; j++) {
      if (after[i][j] !== 0 && before[i][j] === 0) {
        marks.push({ row: i, col: j, kind: "fresh" });
      }
    }
  }
  return marks;
}

export function parsePairs(text: string): ParsedPairs {
  const parts = text.split(/[^0-9]+/);
  const numbers: number[] = [];
  for (const part of parts) {
    if (part !== "") {
      numbers.push(Number(part));
    }
  }
  if (numbers.length === 0) {
    return { matrix: null, error: "Введите хотя бы одну пару, например: 1 2, 2 3." };
  }
  if (numbers.length % 2 !== 0) {
    return { matrix: null, error: "У последней пары нет второго элемента." };
  }
  let size = MIN_SIZE;
  for (const value of numbers) {
    if (value < 1 || value > MAX_SIZE) {
      return { matrix: null, error: "Элементы — числа от 1 до " + MAX_SIZE + "." };
    }
    if (value > size) {
      size = value;
    }
  }
  const matrix: Matrix = [];
  for (let i = 0; i < size; i++) {
    const row: number[] = [];
    for (let j = 0; j < size; j++) {
      row.push(0);
    }
    matrix.push(row);
  }
  for (let i = 0; i < numbers.length; i = i + 2) {
    matrix[numbers[i] - 1][numbers[i + 1] - 1] = 1;
  }
  return { matrix: matrix, error: "" };
}

export function pairsToText(matrix: Matrix): string {
  const pairs: string[] = [];
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix.length; j++) {
      if (matrix[i][j] !== 0) {
        pairs.push(i + 1 + " " + (j + 1));
      }
    }
  }
  return pairs.join(", ");
}

export function pairHint(matrix: Matrix, row: number, col: number): string {
  const pair = pairText(row, col);
  if (row === col) {
    if (matrix[row][col] !== 0) {
      return "Пара " + pair + " есть — на графе это петля у вершины " + (row + 1) + ".";
    }
    return "Пары " + pair + " нет — у вершины " + (row + 1) + " нет петли.";
  }
  const mirror = pairText(col, row);
  if (matrix[row][col] !== 0) {
    return (
      "Пара " +
      pair +
      " есть — на графе это стрелка " +
      (row + 1) +
      " → " +
      (col + 1) +
      ". Пунктиром обведена зеркальная клетка " +
      mirror +
      "."
    );
  }
  return "Пары " + pair + " нет. Пунктиром обведена зеркальная клетка " + mirror + ".";
}
