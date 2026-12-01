import { describe, expect, it } from "vitest";
import {
  canSolve,
  cellRecipe,
  cellSize,
  emptyGuesses,
  gradeGuesses,
  gradesText,
  multiplyRule,
  operandTitle,
  powerSteps,
  propertyHolds,
} from "./relationStudy";

const CHAIN = [
  [0, 1, 0],
  [0, 0, 1],
  [0, 0, 0],
];

describe("relation study", () => {
  it("names the left matrix of the product", () => {
    expect(operandTitle(2)).toBe("A");
    expect(operandTitle(3)).toBe("A²");
    expect(operandTitle(5)).toBe("A⁴");
  });

  it("explains each kind of multiplication without the answer", () => {
    expect(multiplyRule("classic", 3).meaning).toContain("путей длины 3");
    expect(multiplyRule("classic", 3).formula).toContain("A²");
    expect(multiplyRule("logical", 2).meaning).toContain("хотя бы один путь");
    expect(multiplyRule("tropical", 2).formula).toContain("максимум");
  });

  it("says which row and column make a cell", () => {
    expect(cellRecipe(0, 3, 3)).toBe("Клетка (1, 4): строка 1 из A² и столбец 4 из A.");
  });

  it("opens a power only after the previous one is solved", () => {
    expect(canSolve(2, [])).toBe(true);
    expect(canSolve(3, [])).toBe(false);
    expect(canSolve(3, [2])).toBe(true);
    const states = powerSteps(3, [2]).map((step) => step.state);
    expect(states).toEqual(["done", "current", "locked", "locked"]);
    const later = powerSteps(2, [2, 3]).map((step) => step.state);
    expect(later).toEqual(["done", "done", "open", "locked"]);
    expect(powerSteps(2, [2])[0].state).toBe("done");
  });

  it("checks guesses about the properties", () => {
    expect(propertyHolds(CHAIN, "reflexive")).toBe(false);
    expect(propertyHolds(CHAIN, "antisymmetric")).toBe(true);
    const guesses = emptyGuesses();
    guesses.reflexive = "no";
    guesses.symmetric = "yes";
    const grades = gradeGuesses(CHAIN, guesses);
    expect(grades).toEqual({
      reflexive: "right",
      symmetric: "wrong",
      antisymmetric: "empty",
      transitive: "empty",
    });
    expect(gradesText(grades)).toBe("Верно: 1 из 4. Без ответа: 2.");
  });

  it("makes cells smaller for big matrices", () => {
    expect(cellSize(4)).toBe("38px");
    expect(cellSize(7)).toBe("34px");
    expect(cellSize(9)).toBe("30px");
  });
});
