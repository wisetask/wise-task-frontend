import { describe, expect, it } from "vitest";
import type { User } from "../model/types";
import { canChangeTask } from "./taskAccess";

function user(id: string, role: User["role"]): User {
  return {
    id: id,
    email: id + "@mail.ru",
    role: role,
    firstName: "Иван",
    lastName: "Иванов",
    patronymic: null,
  };
}

describe("canChangeTask", () => {
  it("lets an admin change any task", () => {
    expect(canChangeTask(user("u1", "ADMIN"), "u2")).toBe(true);
  });

  it("lets an author change only own tasks", () => {
    expect(canChangeTask(user("u1", "AUTHOR"), "u1")).toBe(true);
    expect(canChangeTask(user("u1", "AUTHOR"), "u2")).toBe(false);
    expect(canChangeTask(user("", "AUTHOR"), "")).toBe(false);
  });

  it("never lets a student or a guest change a task", () => {
    expect(canChangeTask(user("u1", "USER"), "u1")).toBe(false);
    expect(canChangeTask(null, "u1")).toBe(false);
  });
});
