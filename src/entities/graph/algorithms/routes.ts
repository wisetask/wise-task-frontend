import type { Edge, Graph } from "../model/types";
import { arcsFrom } from "./arcs";
import {
  compareNames,
  createRecorder,
  failed,
  finished,
  manyChoice,
  nameOf,
  namesOf,
  singleChoice,
  snap,
  sortedVertexIds,
  vertexOptions,
  yesNoChoice,
  type Trace,
} from "./trace";

export const HAMILTON_LIMIT = 10;
const SHOWN_STEPS = 240;

interface EulerCheck {
  starts: string[];
  isCycle: boolean;
  reason: string;
}

function degreesOf(graph: Graph): Record<string, { in: number; out: number }> {
  const degrees: Record<string, { in: number; out: number }> = {};
  for (const vertex of graph.vertices) {
    degrees[vertex.id] = { in: 0, out: 0 };
  }
  for (const edge of graph.edges) {
    degrees[edge.source].out = degrees[edge.source].out + 1;
    degrees[edge.target].in = degrees[edge.target].in + 1;
  }
  return degrees;
}

function edgesAreTogether(graph: Graph, first: string): boolean {
  const reached = [first];
  for (const id of reached) {
    for (const arc of arcsFrom(graph, id, true)) {
      if (!reached.includes(arc.to)) {
        reached.push(arc.to);
      }
    }
  }
  return graph.edges.every((edge) => reached.includes(edge.source));
}

function checkEuler(graph: Graph, used: string[]): EulerCheck {
  const degrees = degreesOf(graph);
  if (!edgesAreTogether(graph, used[0])) {
    return {
      starts: [],
      isCycle: false,
      reason: "Рёбра лежат в разных частях графа, одним маршрутом их не пройти.",
    };
  }
  if (graph.isDirected) {
    const starts = used.filter((id) => degrees[id].out - degrees[id].in === 1);
    const uneven = used.filter((id) => degrees[id].out !== degrees[id].in);
    if (uneven.length === 0) {
      return { starts: used, isCycle: true, reason: "" };
    }
    if (starts.length === 1 && uneven.length === 2) {
      return { starts, isCycle: false, reason: "" };
    }
    return {
      starts: [],
      isCycle: false,
      reason: `Входящих и исходящих рёбер не поровну у вершин ${namesOf(graph, uneven).join(", ")}. Маршрута нет.`,
    };
  }
  const odd = used.filter((id) => (degrees[id].in + degrees[id].out) % 2 === 1);
  if (odd.length === 0) {
    return { starts: used, isCycle: true, reason: "" };
  }
  if (odd.length === 2) {
    return { starts: odd, isCycle: false, reason: "" };
  }
  return {
    starts: [],
    isCycle: false,
    reason: `Вершин нечётной степени ${odd.length}: ${namesOf(graph, odd).join(", ")}. А нужно 0 или 2 — маршрута нет.`,
  };
}

function freeEdge(graph: Graph, id: string, passed: Set<string>): Edge | undefined {
  const other = (edge: Edge) => (edge.source === id ? edge.target : edge.source);
  return graph.edges
    .filter((edge) => !passed.has(edge.id))
    .filter((edge) => edge.source === id || (!graph.isDirected && edge.target === id))
    .sort((first, second) =>
      compareNames(nameOf(graph, other(first)), nameOf(graph, other(second))),
    )[0];
}

export function runEuler(graph: Graph): Trace {
  if (graph.edges.length === 0) {
    return failed("Нарисуйте хотя бы одно ребро.");
  }
  const recorder = createRecorder(graph, "Стек");
  const degrees = degreesOf(graph);
  const used = sortedVertexIds(graph).filter((id) => degrees[id].in + degrees[id].out > 0);
  const check = checkEuler(graph, used);
  for (const id of used) {
    const { in: incoming, out } = degrees[id];
    recorder.labels[id] = graph.isDirected ? `${incoming}/${out}` : String(incoming + out);
  }
  const rule = graph.isDirected
    ? "Числа у вершин — сколько рёбер входит и выходит."
    : "Числа у вершин — степени.";
  snap(recorder, { line: 0, note: rule + " По ним видно, есть ли маршрут по всем рёбрам." });
  if (check.starts.length === 0) {
    recorder.result = "нет";
    snap(recorder, {
      line: 0,
      note: check.reason,
      choice: yesNoChoice("Можно ли пройти по каждому ребру ровно один раз?", false, check.reason),
    });
    return finished(recorder);
  }

  const start = check.starts[0];
  const stack = [start];
  const passed = new Set<string>();
  const route: string[] = [];
  const sign = graph.isDirected ? " → " : " — ";
  recorder.labels = {};
  recorder.structure = namesOf(graph, stack);
  snap(recorder, {
    line: 1,
    note: check.isCycle
      ? `Есть эйлеров цикл, начинать можно с любой вершины. Берём ${nameOf(graph, start)}.`
      : `Цикла нет, но есть эйлеров путь. Начинаем с ${nameOf(graph, start)}.`,
    current: start,
    choice: manyChoice(
      "С каких вершин можно начать маршрут по всем рёбрам?",
      vertexOptions(graph, used),
      check.starts,
      check.isCycle
        ? "Все степени подходят для цикла, поэтому начать можно откуда угодно."
        : graph.isDirected
          ? "Путь начинается там, где выходящих рёбер на одно больше, чем входящих."
          : "Путь начинается и заканчивается в вершинах нечётной степени.",
      recorder.steps.length,
      { kind: "vertices" },
    ),
  });

  while (stack.length > 0) {
    const id = stack[stack.length - 1];
    const name = nameOf(graph, id);
    const edge = freeEdge(graph, id, passed);
    const choice = yesNoChoice(
      `Есть ли из ${name} непройденное ребро?`,
      edge !== undefined,
      edge === undefined
        ? `Все рёбра у ${name} пройдены — снимаем её со стека в ответ.`
        : `Да, по нему и идём дальше.`,
    );
    if (edge === undefined) {
      stack.pop();
      route.unshift(id);
      recorder.visited = route.slice();
      recorder.structure = namesOf(graph, stack);
      recorder.result = namesOf(graph, route).join(sign);
      snap(recorder, {
        line: 4,
        note: `Из ${name} непройденных рёбер нет: снимаем её со стека и дописываем в начало ответа.`,
        current: id,
        choice,
      });
      continue;
    }
    const next = edge.source === id ? edge.target : edge.source;
    passed.add(edge.id);
    stack.push(next);
    recorder.treeEdges.push(edge.id);
    recorder.structure = namesOf(graph, stack);
    snap(recorder, {
      line: 3,
      note: `Идём по ребру ${name}${sign}${nameOf(graph, next)}. Больше его не используем.`,
      current: next,
      activeEdge: edge.id,
    });
  }
  for (const [index, id] of route.entries()) {
    recorder.labels[id] ??= String(index + 1);
  }
  snap(recorder, {
    line: 5,
    note: `Все рёбра пройдены по одному разу. Это эйлеров ${check.isCycle ? "цикл" : "путь"}.`,
  });
  return finished(recorder);
}

export function runHamilton(graph: Graph, startId: string): Trace {
  const ids = sortedVertexIds(graph);
  if (!ids.includes(startId)) {
    return failed("Выберите вершину, с которой начать.");
  }
  if (ids.length < 3) {
    return failed("Нужны хотя бы три вершины.");
  }
  if (ids.length > HAMILTON_LIMIT) {
    return failed(
      `Алгоритм перебирает все пути, на большом графе это слишком долго. Возьмите граф до ${HAMILTON_LIMIT} вершин.`,
    );
  }
  const recorder = createRecorder(graph, "Путь");
  const sign = graph.isDirected ? " → " : " — ";
  const arcs = new Map(ids.map((id) => [id, arcsFrom(graph, id, false)]));
  const path = [startId];
  const pathEdges: string[] = [];
  let isCut = false;

  function record(options: Parameters<typeof snap>[1]) {
    if (recorder.steps.length >= SHOWN_STEPS) {
      isCut = true;
      return;
    }
    recorder.structure = namesOf(graph, path);
    recorder.visited = path.slice();
    recorder.treeEdges = pathEdges.slice();
    recorder.labels = Object.fromEntries(path.map((id, index) => [id, String(index + 1)]));
    snap(recorder, options);
  }

  function extend(id: string): boolean {
    const name = nameOf(graph, id);
    const near = arcs.get(id) ?? [];
    if (path.length === ids.length) {
      const closing = near.find((arc) => arc.to === startId);
      if (closing === undefined) {
        record({
          line: 2,
          note: `В пути все вершины, но из ${name} нет ребра обратно в ${nameOf(graph, startId)}.`,
          current: id,
        });
        return false;
      }
      pathEdges.push(closing.edge.id);
      return true;
    }
    const open = near.filter((arc, index) => {
      const isFirst = near.findIndex((item) => item.to === arc.to) === index;
      return isFirst && !path.includes(arc.to);
    });
    for (const arc of open) {
      const options = ids.filter((item) => !path.includes(item));
      path.push(arc.to);
      pathEdges.push(arc.edge.id);
      record({
        line: 3,
        note: `Из ${name} идём в ${nameOf(graph, arc.to)}: её ещё нет в пути.`,
        current: arc.to,
        activeEdge: arc.edge.id,
        choice:
          open.length === 1 && options.length > 1
            ? singleChoice(
                `Куда можно пойти из ${name}?`,
                vertexOptions(graph, options),
                arc.to,
                `Из вершин не в пути с ${name} соединена только ${nameOf(graph, arc.to)}.`,
                recorder.steps.length,
                { kind: "vertices" },
              )
            : null,
      });
      if (extend(arc.to)) {
        return true;
      }
      path.pop();
      pathEdges.pop();
      record({
        line: 4,
        note: `Через ${nameOf(graph, arc.to)} цикл не собрать — убираем её из пути и пробуем дальше.`,
        current: id,
      });
    }
    return false;
  }

  record({
    line: 0,
    note: `Начинаем путь с ${nameOf(graph, startId)}. Цикл проходит через все вершины, поэтому начало не важно.`,
    current: startId,
  });
  const isFound = extend(startId);
  const skipped = isCut ? " Часть перебора пропустили: дальше шаги такие же." : "";
  if (isFound) {
    recorder.structure = [];
    recorder.visited = path.slice();
    recorder.treeEdges = pathEdges.slice();
    recorder.labels = Object.fromEntries(path.map((id, index) => [id, String(index + 1)]));
    recorder.result = [...namesOf(graph, path), nameOf(graph, startId)].join(sign);
  } else {
    recorder.structure = [];
    recorder.visited = [];
    recorder.treeEdges = [];
    recorder.labels = {};
    recorder.result = "нет";
  }
  snap(recorder, {
    line: isFound ? 2 : 5,
    note:
      (isFound
        ? `В пути все вершины, и из последней есть ребро в ${nameOf(graph, startId)} — гамильтонов цикл найден.`
        : "Перебрали все варианты — гамильтонова цикла нет.") + skipped,
  });
  if (recorder.steps.length > 1) {
    recorder.steps[1].choice = yesNoChoice(
      "Как думаете, есть ли здесь цикл через все вершины?",
      isFound,
      isFound
        ? "Есть. Посмотрите, в каком порядке его соберёт перебор."
        : "Нет. Перебор это проверит: ни один путь не замкнётся.",
    );
  }
  return finished(recorder);
}
