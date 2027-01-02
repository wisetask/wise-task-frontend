// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { addEdge, addVertex, createEmptyGraph } from "@/entities/graph";
import type { CanvasAnswer } from "../lib/canvasAnswer";
import GraphCanvas from "./GraphCanvas.vue";

const pair = addVertex(addVertex(createEmptyGraph(false), 0, 0), 100, 0);
const graph = addEdge(pair, pair.vertices[0].id, pair.vertices[1].id);

function canvas(answer: CanvasAnswer | null) {
  return mount(GraphCanvas, { props: { graph, readonly: true, answer } });
}

describe("GraphCanvas with a question", () => {
  it("reports a clicked vertex and ignores edges", async () => {
    const wrapper = canvas({ kind: "vertex", open: true, marks: {} });
    await wrapper.find(".graph-edge").trigger("click");
    expect(wrapper.emitted("answer")).toBeUndefined();
    await wrapper.findAll(".graph-vertex")[1].trigger("click");
    expect(wrapper.emitted("answer")).toEqual([[graph.vertices[1].id]]);
  });

  it("does not take an answer when the question is closed or absent", async () => {
    for (const answer of [null, { kind: "edge", open: false, marks: {} } as const]) {
      const wrapper = canvas(answer);
      await wrapper.find(".graph-edge").trigger("click");
      await wrapper.find(".graph-vertex").trigger("click");
      expect(wrapper.emitted("answer")).toBeUndefined();
    }
  });

  it("draws a mark for the answer", () => {
    const edgeId = graph.edges[0].id;
    const wrapper = canvas({ kind: "edge", open: false, marks: { [edgeId]: "right" } });
    expect(wrapper.find(".answer-marks__edge--right").exists()).toBe(true);
  });
});
