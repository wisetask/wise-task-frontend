import { describe, expect, it } from "vitest";
import { pluginAnswer } from "./pluginAnswer";

describe("pluginAnswer", () => {
  it("turns a property answer into words", () => {
    expect(pluginAnswer("GRAPH_PROPERTY", ["true"])).toEqual({
      text: "Свойство выполняется.",
      tone: "yes",
    });
    expect(pluginAnswer("GRAPH_PROPERTY", ["false"]).tone).toBe("no");
  });

  it("shows a characteristic as a value", () => {
    expect(pluginAnswer("GRAPH_CHARACTERISTIC", ["5"])).toEqual({
      text: "Значение: 5",
      tone: "value",
    });
  });

  it("talks about the new graph for a two graph plugin", () => {
    expect(pluginAnswer("GRAPH_NEW_GRAPH", ["true"]).text).toBe("Новый граф подходит.");
    expect(pluginAnswer("GRAPH_NEW_GRAPH", ["false"]).text).toBe("Новый граф не подходит.");
  });

  it("says when the plugin returned nothing or something unexpected", () => {
    expect(pluginAnswer("GRAPH_PROPERTY", []).tone).toBe("empty");
    expect(pluginAnswer("GRAPH_PROPERTY", [null]).tone).toBe("empty");
    expect(pluginAnswer("GRAPH_PROPERTY", ["maybe"]).text).toBe("Ответ плагина: maybe");
  });
});
