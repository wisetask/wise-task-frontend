import type { Graph } from "../model/types";
import { hasNegativeWeight, weightNote, weightOf } from "./arcs";
import {
  createRecorder,
  failed,
  finished,
  manyChoice,
  nameOf,
  namesOf,
  numberChoice,
  numberText,
  plusText,
  snap,
  sortedVertexIds,
  vertexOptions,
  type Trace,
} from "./trace";

export const MATRIX_LIMIT = 10;

interface Way {
  length: number;
  edges: string[];
}

type Ways = Record<string, Record<string, Way>>;

const NO_WAY: Way = { length: Infinity, edges: [] };

function directWays(graph: Graph, ids: string[]): Ways {
  const ways: Ways = {};
  for (const from of ids) {
    ways[from] = {};
    for (const to of ids) {
      ways[from][to] = from === to ? { length: 0, edges: [] } : NO_WAY;
    }
  }
  for (const edge of graph.edges) {
    if (edge.source === edge.target) {
      continue;
    }
    const way = { length: weightOf(graph, edge), edges: [edge.id] };
    if (way.length < ways[edge.source][edge.target].length) {
      ways[edge.source][edge.target] = way;
    }
    if (!graph.isDirected && way.length < ways[edge.target][edge.source].length) {
      ways[edge.target][edge.source] = way;
    }
  }
  return ways;
}

function through(ways: Ways, from: string, middle: string, to: string): Way {
  const first = ways[from][middle];
  const second = ways[middle][to];
  return { length: first.length + second.length, edges: [...first.edges, ...second.edges] };
}

export function runFloyd(graph: Graph): Trace {
  const ids = sortedVertexIds(graph);
  if (ids.length < 2) {
    return failed("Нужны хотя бы две вершины.");
  }
  if (ids.length > MATRIX_LIMIT) {
    return failed(
      `Матрица больше ${MATRIX_LIMIT} × ${MATRIX_LIMIT} на экране не читается. Возьмите граф до ${MATRIX_LIMIT} вершин.`,
    );
  }
  const recorder = createRecorder(graph, "Разрешены промежуточные");
  const ways = directWays(graph, ids);
  recorder.tableHead = ["", ...namesOf(graph, ids)];
  recorder.table = ids.map((from) => ({
    id: from,
    cells: [nameOf(graph, from), ...ids.map((to) => numberText(ways[from][to].length))],
    changed: false,
    done: false,
  }));

  function improve(from: string, to: string, way: Way) {
    ways[from][to] = way;
    const row = recorder.table[ids.indexOf(from)];
    row.cells[ids.indexOf(to) + 1] = numberText(way.length);
    row.changed = true;
    row.focus = ids.indexOf(to) + 1;
  }

  snap(recorder, {
    line: 0,
    note: "В матрице веса рёбер, на диагонали нули, где ребра нет — ∞." + weightNote(graph),
  });
  for (const middle of ids) {
    const middleName = nameOf(graph, middle);
    recorder.structure.push(middleName);
    recorder.frontier = [];
    recorder.treeEdges = [];
    snap(recorder, {
      line: 1,
      note: `Разрешаем проходить через ${middleName}. Ищем пары, которым это помогает.`,
      current: middle,
    });
    for (const from of ids) {
      for (const to of ids) {
        const isMirror = !graph.isDirected && ids.indexOf(from) > ids.indexOf(to);
        const before = ways[from][to].length;
        const way = through(ways, from, middle, to);
        if (isMirror || from === middle || to === middle || way.length >= before) {
          continue;
        }
        const first = ways[from][middle].length;
        const second = ways[middle][to].length;
        const pair = `d[${nameOf(graph, from)}][${nameOf(graph, to)}]`;
        const sum = `d[${nameOf(graph, from)}][${middleName}] + d[${middleName}][${nameOf(graph, to)}] = ${first}${plusText(second)} = ${way.length}`;
        improve(from, to, way);
        if (!graph.isDirected) {
          improve(to, from, { length: way.length, edges: way.edges.slice().reverse() });
        }
        recorder.frontier = [from, to];
        recorder.treeEdges = way.edges;
        snap(recorder, {
          line: 3,
          note: `${sum}, это меньше ${numberText(before)} — обновляем ${pair}.`,
          current: middle,
          choice: numberChoice(
            `Каким станет ${pair}, если пройти через ${middleName}?`,
            way.length,
            [before, first, second, way.length + 1],
            `${sum} — меньше, чем ${numberText(before)}.`,
            recorder.steps.length,
          ),
        });
      }
    }
  }
  recorder.frontier = [];
  recorder.treeEdges = [];
  const looped = ids.find((id) => ways[id][id].length < 0);
  if (looped !== undefined) {
    recorder.result = "есть отрицательный цикл";
    snap(recorder, {
      line: 4,
      note: `d[${nameOf(graph, looped)}][${nameOf(graph, looped)}] меньше нуля: в графе есть цикл отрицательного веса, кратчайших путей нет.`,
      current: looped,
    });
    return finished(recorder);
  }
  recorder.result = "матрица кратчайших расстояний";
  snap(recorder, {
    line: 5,
    note: "Готово: в клетке (i, j) длина кратчайшего пути из i в j.",
  });
  return finished(recorder);
}

export function runCenter(graph: Graph): Trace {
  const ids = sortedVertexIds(graph);
  if (ids.length === 0) {
    return failed("Поставьте хотя бы одну вершину.");
  }
  if (hasNegativeWeight(graph)) {
    return failed(
      "С отрицательными весами расстояния не посчитать. Уберите их или возьмите пример.",
    );
  }
  const ways = directWays(graph, ids);
  for (const middle of ids) {
    for (const from of ids) {
      for (const to of ids) {
        const way = through(ways, from, middle, to);
        if (way.length < ways[from][to].length) {
          ways[from][to] = way;
        }
      }
    }
  }
  if (ids.some((from) => ids.some((to) => ways[from][to].length === Infinity))) {
    return failed(
      "Не до всех вершин можно дойти, поэтому расстояния бесконечны. Соедините граф или возьмите пример.",
    );
  }

  const recorder = createRecorder(graph, "");
  const eccentricity: Record<string, number> = {};
  recorder.tableHead = ["Вершина", "Эксцентриситет"];
  recorder.table = ids.map((id) => ({
    id,
    cells: [nameOf(graph, id), "—"],
    changed: false,
    done: false,
  }));
  snap(recorder, {
    line: 0,
    note: "Для каждой вершины найдём, как далеко от неё самая дальняя вершина." + weightNote(graph),
  });
  for (const [index, from] of ids.entries()) {
    const distances = ids.map((to) => ways[from][to].length);
    const farthest = Math.max(...distances);
    const far = ids.filter((to) => ways[from][to].length === farthest);
    const name = nameOf(graph, from);
    eccentricity[from] = farthest;
    recorder.labels = {};
    for (const to of ids) {
      recorder.labels[to] = String(ways[from][to].length);
    }
    recorder.treeEdges = ways[from][far[0]].edges;
    recorder.frontier = far.filter((id) => id !== from);
    recorder.table[index].cells[1] = String(farthest);
    recorder.table[index].changed = true;
    recorder.table[index].done = true;
    snap(recorder, {
      line: 1,
      note: `От ${name} дальше всего ${namesOf(graph, far).join(", ")}: расстояние ${farthest}. Это эксцентриситет ${name}.`,
      current: from,
      choice: numberChoice(
        `Чему равен эксцентриситет вершины ${name}?`,
        farthest,
        [farthest - 1, farthest + 1, farthest + 2].filter((value) => value > 0),
        `Самая дальняя от ${name} — ${namesOf(graph, far).join(", ")}, до неё ${farthest}.`,
        recorder.steps.length,
      ),
    });
  }
  const radius = Math.min(...Object.values(eccentricity));
  const diameter = Math.max(...Object.values(eccentricity));
  const center = ids.filter((id) => eccentricity[id] === radius);
  recorder.labels = {};
  for (const id of ids) {
    recorder.labels[id] = String(eccentricity[id]);
  }
  recorder.frontier = [];
  recorder.treeEdges = [];
  recorder.visited = center;
  recorder.result = `радиус ${radius}, диаметр ${diameter}, центр: ${namesOf(graph, center).join(", ")}`;
  snap(recorder, {
    line: 2,
    note: `Наименьший эксцентриситет ${radius} — радиус, наибольший ${diameter} — диаметр. Центр — вершины с эксцентриситетом ${radius}.`,
    choice: manyChoice(
      "Какие вершины образуют центр графа?",
      vertexOptions(graph, ids),
      center,
      `Центр — вершины с наименьшим эксцентриситетом, здесь он равен ${radius}.`,
      recorder.steps.length,
      { kind: "vertices" },
    ),
  });
  return finished(recorder);
}
