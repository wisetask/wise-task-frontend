import { describe, expect, it } from "vitest";
import {
  ALGORITHMS,
  findAlgorithm,
  firstVertexId,
  lastVertexId,
  searchAlgorithms,
} from "./catalog";
import {
  bridgesExample,
  buildGraph,
  centerExample,
  coloringExample,
  cycleExample,
  dagExample,
  eulerExample,
  floydExample,
  flowExample,
  hamiltonExample,
  strongExample,
  weightedExample,
} from "./examples";
import { readNumberAnswer } from "./numberAnswer";
import {
  NONE_OPTION,
  runBellmanFord,
  runBfs,
  runBipartite,
  runBridges,
  runCenter,
  runColoring,
  runComponents,
  runCutVertices,
  runCycle,
  runDfs,
  runDijkstra,
  runEuler,
  runFloyd,
  runHamilton,
  runKruskal,
  runMaxFlow,
  runPrim,
  runStrongComponents,
  runTopologicalSort,
  type Trace,
} from "@/entities/graph";

function lastStep(trace: Trace) {
  return trace.steps[trace.steps.length - 1];
}

describe("every algorithm on its example", () => {
  it("runs without errors, uses valid lines and fair questions", () => {
    for (const info of ALGORITHMS) {
      const graph = info.example();
      const trace = info.run(graph, firstVertexId(graph), lastVertexId(graph));
      expect(trace.error).toBe("");
      expect(trace.steps.length).toBeGreaterThan(2);
      for (const step of trace.steps) {
        expect(step.line).toBeGreaterThanOrEqual(0);
        expect(step.line).toBeLessThan(info.lines.length);
        if (step.choice !== null) {
          const ids = step.choice.options.map((option) => option.id);
          for (const answer of step.choice.answers) {
            expect(ids).toContain(answer);
          }
          expect(ids.length).toBeGreaterThanOrEqual(2);
          const vertexIds = graph.vertices.map((vertex) => vertex.id);
          const edgeIds = graph.edges.map((edge) => edge.id);
          const real = ids.filter((id) => id !== NONE_OPTION.id);
          if (step.choice.kind === "vertices") {
            expect(real.every((id) => vertexIds.includes(id))).toBe(true);
          } else if (step.choice.kind === "edges") {
            expect(real.every((id) => edgeIds.includes(id))).toBe(true);
          } else if (step.choice.kind === "number") {
            expect(readNumberAnswer(step.choice.answers[0], step.choice.answers)).toBe(
              step.choice.answers[0],
            );
          }
        }
      }
    }
  });

  it("does not always put the right answer first", () => {
    let questions = 0;
    let first = 0;
    for (const info of ALGORITHMS) {
      const graph = info.example();
      for (const step of info.run(graph, firstVertexId(graph), lastVertexId(graph)).steps) {
        if (step.choice !== null && !step.choice.multiple && step.choice.options.length > 2) {
          questions = questions + 1;
          if (step.choice.options[0].id === step.choice.answers[0]) {
            first = first + 1;
          }
        }
      }
    }
    expect(questions).toBeGreaterThan(10);
    expect(first).toBeLessThan(questions / 2);
  });

  it("finds an algorithm by id and falls back to the first", () => {
    expect(findAlgorithm("kruskal").title).toBe("Краскал");
    expect(findAlgorithm("nope").id).toBe("bfs");
  });
});

describe("traversals", () => {
  const path = buildGraph(
    false,
    [
      [0, 0],
      [100, 0],
      [200, 0],
      [300, 0],
    ],
    [
      [1, 2],
      [2, 3],
    ],
  );

  it("counts edges from the start in BFS and reports unreachable vertices", () => {
    const step = lastStep(runBfs(path, "v1"));
    expect(step.labels).toEqual({ v1: "0", v2: "1", v3: "2" });
    expect(step.note).toContain("Не достигли: 4");
  });

  it("numbers vertices in the order DFS enters them", () => {
    const step = lastStep(runDfs(path, "v2"));
    expect(step.labels).toEqual({ v2: "1", v1: "2", v3: "3" });
  });

  it("asks which neighbours go to the BFS queue", () => {
    const steps = runBfs(path, "v1").steps;
    const asked = steps.filter((step) => step.choice !== null && step.choice.multiple);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked[0].choice?.answers).toEqual(["v2"]);
  });

  it("asks to start without a start vertex", () => {
    expect(runBfs(path, "").error).not.toBe("");
  });

  it("counts components", () => {
    const step = lastStep(runComponents(path));
    expect(step.note).toContain("Компонент связности: 2");
  });

  it("finds an odd cycle when the graph is not bipartite", () => {
    const triangle = buildGraph(
      false,
      [
        [0, 0],
        [100, 0],
        [50, 80],
      ],
      [
        [1, 2],
        [2, 3],
        [3, 1],
      ],
    );
    expect(lastStep(runBipartite(triangle)).note).toContain("не двудольный");
    expect(lastStep(runBipartite(path)).note).toContain("двудольный");
  });
});

describe("shortest paths", () => {
  it("finds distances with Dijkstra", () => {
    const graph = weightedExample();
    const step = lastStep(runDijkstra(graph, "v1"));
    expect(step.labels).toEqual({ v1: "0", v2: "3", v3: "2", v4: "8", v5: "10", v6: "13" });
    expect(step.treeEdges.length).toBe(5);
  });

  it("refuses negative weights in Dijkstra but handles them in Bellman — Ford", () => {
    const graph = findAlgorithm("bellman-ford").example();
    expect(runDijkstra(graph, "v1").error).toContain("отрицательным");
    const step = lastStep(runBellmanFord(graph, "v1"));
    expect(step.labels).toEqual({ v1: "0", v2: "2", v3: "7", v4: "4", v5: "-2" });
  });

  it("detects a negative cycle", () => {
    const graph = buildGraph(
      true,
      [
        [0, 0],
        [100, 0],
        [50, 80],
      ],
      [
        [1, 2, 1],
        [2, 3, -3],
        [3, 2, 1],
      ],
    );
    expect(lastStep(runBellmanFord(graph, "v1")).note).toContain("отрицательного веса");
  });
});

describe("spanning trees", () => {
  it("gives the same weight with Prim and Kruskal", () => {
    const graph = weightedExample();
    expect(lastStep(runPrim(graph, "v1")).result).toBe("Вес дерева: 13");
    expect(lastStep(runKruskal(graph)).result).toBe("Вес остова: 13");
  });

  it("builds a forest for a disconnected graph", () => {
    const graph = buildGraph(
      false,
      [
        [0, 0],
        [100, 0],
        [300, 0],
        [400, 0],
      ],
      [
        [1, 2, 1],
        [3, 4, 2],
      ],
    );
    expect(lastStep(runKruskal(graph)).note).toContain("лес из 2");
    expect(lastStep(runPrim(graph, "v1")).note).toContain("несвязный");
  });
});

describe("topological sort", () => {
  it("orders a DAG so that every edge goes forward", () => {
    const graph = findAlgorithm("topological").example();
    const step = lastStep(runTopologicalSort(graph));
    expect(step.result).toBe("1 → 2 → 3 → 4 → 5 → 6");
  });

  it("needs a directed graph and finds cycles", () => {
    const loop = buildGraph(
      true,
      [
        [0, 0],
        [100, 0],
      ],
      [
        [1, 2],
        [2, 1],
      ],
    );
    expect(runTopologicalSort(weightedExample()).error).toContain("ориентированного");
    expect(lastStep(runTopologicalSort(loop)).note).toContain("есть цикл");
  });
});

describe("search in the catalogue", () => {
  it("keeps groups and finds algorithms by title or group", () => {
    expect(searchAlgorithms("").flatMap((group) => group.items)).toHaveLength(ALGORITHMS.length);
    expect(searchAlgorithms(" флойд ").map((group) => group.title)).toEqual(["Кратчайшие пути"]);
    expect(searchAlgorithms("маршруты")[0].items).toHaveLength(2);
    expect(searchAlgorithms("раскр")[0].items.map((info) => info.id)).toEqual(["coloring"]);
    expect(searchAlgorithms("нет такого")).toEqual([]);
  });
});

describe("connectivity of vertices and edges", () => {
  it("splits a directed graph into strong components", () => {
    const { groups } = lastStep(runStrongComponents(strongExample()));
    expect([groups.v1, groups.v2, groups.v3]).toEqual([0, 0, 0]);
    expect([groups.v4, groups.v5, groups.v6]).toEqual([1, 1, 1]);
    expect(groups.v7).toBe(2);
    expect(runStrongComponents(bridgesExample()).error).not.toBe("");
  });

  it("finds bridges and cut vertices", () => {
    expect(lastStep(runBridges(bridgesExample())).treeEdges.sort()).toEqual(["e4", "e8"]);
    expect(lastStep(runCutVertices(bridgesExample())).visited.sort()).toEqual(["v3", "v4", "v5"]);
  });

  it("does not call one of two parallel edges a bridge", () => {
    const pair = buildGraph(
      false,
      [
        [0, 0],
        [100, 0],
      ],
      [
        [1, 2],
        [1, 2],
      ],
    );
    expect(lastStep(runBridges(pair)).result).toBe("нет");
  });

  it("shows a cycle or says there is none", () => {
    const step = lastStep(runCycle(cycleExample()));
    expect(step.result).toBe("3 → 5 → 6 → 3");
    expect(step.treeEdges).toHaveLength(3);
    expect(lastStep(runCycle(dagExample())).result).toBe("нет");
  });
});

describe("distances between all vertices", () => {
  it("fills the Floyd matrix", () => {
    const rows = lastStep(runFloyd(floydExample())).table.map((row) => row.cells.slice(1));
    expect(rows).toEqual([
      ["0", "3", "5", "6"],
      ["5", "0", "2", "3"],
      ["3", "6", "0", "1"],
      ["2", "5", "7", "0"],
    ]);
  });

  it("notices a negative cycle and too large graphs", () => {
    const points = Array.from({ length: 11 }, (_, index) => [index * 60, 0]);
    const loop = buildGraph(true, points.slice(0, 2), [
      [1, 2, 1],
      [2, 1, -3],
    ]);
    expect(lastStep(runFloyd(loop)).result).toContain("отрицательный цикл");
    expect(runFloyd(buildGraph(true, points, [])).error).not.toBe("");
  });

  it("finds the center, the radius and the diameter", () => {
    const step = lastStep(runCenter(centerExample()));
    expect(step.result).toBe("радиус 2, диаметр 4, центр: 3, 4");
  });
});

describe("routes", () => {
  it("passes every edge once", () => {
    const step = lastStep(runEuler(eulerExample()));
    expect(step.treeEdges).toHaveLength(eulerExample().edges.length);
    expect(step.result.split(" — ")).toHaveLength(eulerExample().edges.length + 1);
    expect(lastStep(runEuler(coloringExample())).result).toBe("нет");
  });

  it("finds a Hamiltonian cycle or proves there is none", () => {
    expect(lastStep(runHamilton(hamiltonExample(), "v1")).treeEdges).toHaveLength(6);
    expect(lastStep(runHamilton(bridgesExample(), "v1")).result).toBe("нет");
  });
});

describe("coloring and flows", () => {
  it("gives neighbours different colours", () => {
    const graph = coloringExample();
    const { labels, result } = lastStep(runColoring(graph));
    expect(graph.edges.every((edge) => labels[edge.source] !== labels[edge.target])).toBe(true);
    expect(result).toBe("цветов: 4");
  });

  it("finds the maximum flow equal to the minimum cut", () => {
    const step = lastStep(runMaxFlow(flowExample(), "v1", "v6"));
    expect(step.result.split(",")[0]).toBe("12");
    expect([...step.treeEdges].sort()).toEqual(["e4", "e8", "e9"]);
    expect(runMaxFlow(flowExample(), "v1", "v1").error).not.toBe("");
  });
});
