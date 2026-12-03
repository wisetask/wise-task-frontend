import { describe, expect, it } from "vitest";
import type { AdminPlugin } from "./pluginForm";
import {
  canCheckImplementation,
  canManage,
  emptyFilter,
  filterPlugins,
  nanosToMs,
  passedText,
  sortPlugins,
  testRows,
  waitingCount,
} from "./pluginList";

function plugin(id: string, name: string, isValid: boolean, type: AdminPlugin["pluginType"]) {
  const result: AdminPlugin = {
    id: id,
    name: name,
    description: "",
    category: "Графы",
    pluginType: type,
    graphType: "ANY",
    isValid: isValid,
    isInternal: false,
    className: "",
    author: "Иванов Иван",
    authorId: id === "2" ? "me" : "other",
  };
  return result;
}

const PLUGINS = [
  plugin("1", "Связность", true, "GRAPH_PROPERTY"),
  plugin("2", "Число рёбер", false, "GRAPH_CHARACTERISTIC"),
  plugin("3", "Остов", true, "GRAPH_NEW_GRAPH"),
];

describe("filterPlugins", () => {
  it("keeps everything with an empty filter", () => {
    expect(filterPlugins(PLUGINS, emptyFilter(), "me").length).toBe(3);
  });

  it("filters by type, status and text", () => {
    const filter = emptyFilter();
    filter.type = "GRAPH_PROPERTY";
    expect(filterPlugins(PLUGINS, filter, "me").map((item) => item.id)).toEqual(["1"]);
    filter.type = "all";
    filter.status = "waiting";
    expect(filterPlugins(PLUGINS, filter, "me").map((item) => item.id)).toEqual(["2"]);
    filter.status = "all";
    filter.text = "иванов";
    expect(filterPlugins(PLUGINS, filter, "me").length).toBe(3);
    filter.text = "остов";
    expect(filterPlugins(PLUGINS, filter, "me").map((item) => item.id)).toEqual(["3"]);
  });
});

describe("own plugins", () => {
  it("shows only my plugins with the «mine» filter", () => {
    const filter = emptyFilter();
    filter.status = "mine";
    expect(filterPlugins(PLUGINS, filter, "me").map((item) => item.id)).toEqual(["2"]);
    expect(filterPlugins(PLUGINS, filter, "").length).toBe(0);
  });

  it("lets an author manage only own plugins and an admin manage all", () => {
    expect(canManage(PLUGINS[1], "me", false)).toBe(true);
    expect(canManage(PLUGINS[0], "me", false)).toBe(false);
    expect(canManage(PLUGINS[0], "me", true)).toBe(true);
    expect(canManage(PLUGINS[0], "", false)).toBe(false);
  });
});

describe("sortPlugins", () => {
  it("puts waiting plugins first, then by name", () => {
    expect(sortPlugins(PLUGINS).map((item) => item.id)).toEqual(["2", "3", "1"]);
    expect(waitingCount(PLUGINS)).toBe(1);
  });
});

describe("test results", () => {
  it("compares answers and shows time in milliseconds", () => {
    const rows = testRows([
      { result: "true", originalResult: "true", timeResult: 4000000, originalTimeResult: 2000000 },
      { result: "3", originalResult: "4", timeResult: 25000000, originalTimeResult: 0 },
    ]);
    expect(rows[0].same).toBe(true);
    expect(rows[0].time).toBe("4.0 мс (эталон 2.0 мс, ×2.0)");
    expect(rows[1].same).toBe(false);
    expect(rows[1].time).toBe("25 мс");
    expect(passedText(rows)).toBe("Совпало на 1 из 2 тестовых графов");
  });

  it("knows which plugins can be compared", () => {
    expect(canCheckImplementation("GRAPH_PROPERTY")).toBe(true);
    expect(canCheckImplementation("GRAPH_NEW_GRAPH")).toBe(false);
    expect(nanosToMs(500000)).toBe("0.5 мс");
  });
});
