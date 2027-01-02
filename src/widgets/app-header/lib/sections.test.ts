import { describe, expect, it } from "vitest";
import type { DomainId } from "@/shared/config/domains";
import { isSectionActive, visibleSections } from "./sections";

function titles(role: string | null, domainId: DomainId = "graphs"): string[] {
  return visibleSections(role, domainId).map((section) => section.title);
}

describe("visibleSections (graphs)", () => {
  it("shows three public sections to a guest", () => {
    expect(titles(null, "graphs")).toEqual(["Песочница", "Бинарные отношения", "Алгоритмы"]);
  });

  it("adds auth sections for a signed-in user", () => {
    expect(titles("USER", "graphs")).toEqual([
      "Песочница",
      "Задачи",
      "Библиотека графов",
      "Бинарные отношения",
      "Алгоритмы",
      "Мои решения",
    ]);
  });

  it("adds «Конструктор задач» and «Плагины» for an author", () => {
    expect(titles("AUTHOR", "graphs")).toEqual([
      "Песочница",
      "Задачи",
      "Библиотека графов",
      "Бинарные отношения",
      "Алгоритмы",
      "Мои решения",
      "Конструктор задач",
      "Плагины",
    ]);
  });

  it("shows all graphs sections to an admin", () => {
    expect(titles("ADMIN", "graphs")).toEqual([
      "Песочница",
      "Задачи",
      "Библиотека графов",
      "Бинарные отношения",
      "Алгоритмы",
      "Мои решения",
      "Конструктор задач",
      "Плагины",
    ]);
  });

  it("treats an unknown role as a regular signed-in user", () => {
    expect(titles("SOMETHING", "graphs")).toEqual([
      "Песочница",
      "Задачи",
      "Библиотека графов",
      "Бинарные отношения",
      "Алгоритмы",
      "Мои решения",
    ]);
  });

  it("gives every section its address and icon", () => {
    const sections = visibleSections("ADMIN", "graphs");
    expect(sections[0]).toEqual({
      icon: "sandbox",
      title: "Песочница",
      to: "/graphs/sandbox",
    });
    expect(sections[3]).toEqual({
      icon: "relations",
      title: "Бинарные отношения",
      to: "/graphs/relations",
    });
    expect(sections[4]).toEqual({
      icon: "algorithms",
      title: "Алгоритмы",
      to: "/graphs/algorithms",
    });
    expect(sections[7]).toEqual({
      icon: "plugins",
      title: "Плагины",
      to: "/graphs/plugins",
    });
  });
});

describe("visibleSections (comb)", () => {
  it("shows public tasks to a guest and signed-in user", () => {
    expect(titles(null, "comb")).toEqual(["Задачи"]);
    expect(titles("USER", "comb")).toEqual(["Задачи"]);
  });

  it("adds «Конструктор задач» for author and admin", () => {
    expect(titles("AUTHOR", "comb")).toEqual(["Задачи", "Конструктор задач"]);
    expect(titles("ADMIN", "comb")).toEqual(["Задачи", "Конструктор задач"]);
  });
});

describe("isSectionActive", () => {
  it("is active on the section page", () => {
    expect(isSectionActive("/graphs/tasks", "/graphs/tasks")).toBe(true);
  });

  it("is active on a nested page", () => {
    expect(isSectionActive("/graphs/tasks/15", "/graphs/tasks")).toBe(true);
  });

  it("is not active on another section", () => {
    expect(isSectionActive("/graphs/sandbox", "/graphs/tasks")).toBe(false);
  });

  it("does not confuse sections with a common prefix", () => {
    expect(isSectionActive("/graphs/tasks-archive", "/graphs/tasks")).toBe(false);
  });
});
