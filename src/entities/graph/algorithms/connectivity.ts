import type { Graph } from "../model/types";
import { arcsFrom } from "./arcs";
import {
  createRecorder,
  edgeTitle,
  failed,
  finished,
  manyChoice,
  nameOf,
  namesOf,
  numberChoice,
  snap,
  sortedVertexIds,
  vertexOptions,
  yesNoChoice,
  type Trace,
} from "./trace";

const EMPTY_GRAPH = "Поставьте хотя бы одну вершину.";

function reversed(graph: Graph): Graph {
  const edges = graph.edges.map((edge) => ({ ...edge, source: edge.target, target: edge.source }));
  return { ...graph, edges };
}

export function runStrongComponents(graph: Graph): Trace {
  if (graph.vertices.length === 0) {
    return failed(EMPTY_GRAPH);
  }
  if (!graph.isDirected) {
    return failed(
      "Сильная связность есть только у ориентированных графов. Для неориентированных подойдут «Компоненты связности».",
    );
  }
  const recorder = createRecorder(graph, "Порядок выхода");
  const back = reversed(graph);
  const seen = new Set<string>();
  const order: string[] = [];
  const names = (ids: string[]) => namesOf(graph, ids).join(", ");

  function enter(id: string) {
    seen.add(id);
    recorder.frontier.push(id);
    snap(recorder, { line: 0, note: `Входим в ${nameOf(graph, id)}.`, current: id });
    for (const arc of arcsFrom(graph, id, false)) {
      if (!seen.has(arc.to)) {
        enter(arc.to);
      }
    }
    recorder.frontier.pop();
    recorder.visited.push(id);
    order.push(id);
    recorder.structure = namesOf(graph, order);
    snap(recorder, {
      line: 0,
      note: `Из ${nameOf(graph, id)} идти больше некуда — выходим и дописываем её в список.`,
      current: id,
    });
  }

  for (const id of sortedVertexIds(graph)) {
    if (!seen.has(id)) {
      enter(id);
    }
  }

  recorder.visited = [];
  snap(recorder, {
    line: 1,
    note: "Теперь идём по рёбрам в обратную сторону. Список читаем с конца.",
  });

  const groups: string[][] = [];
  const assigned = new Set<string>();
  for (const root of order.slice().reverse()) {
    if (assigned.has(root)) {
      continue;
    }
    const free = sortedVertexIds(graph).filter((id) => !assigned.has(id) && id !== root);
    const group = [root];
    const entered: { id: string; edgeId: string; from: string }[] = [];
    assigned.add(root);
    for (let index = 0; index < group.length; index++) {
      for (const arc of arcsFrom(back, group[index], false)) {
        if (!assigned.has(arc.to)) {
          assigned.add(arc.to);
          group.push(arc.to);
          entered.push({ id: arc.to, edgeId: arc.edge.id, from: group[index] });
        }
      }
    }
    const number = groups.length;
    const partners = group.slice(1);
    const title = nameOf(graph, root);
    const why =
      partners.length === 0
        ? `По развёрнутым рёбрам из ${title} не дойти ни до одной свободной вершины — она одна в компоненте.`
        : `По развёрнутым рёбрам из ${title} доходим до ${names(partners)}: из них есть путь в ${title}, а из ${title} — в них.`;
    recorder.groups[root] = number;
    recorder.labels[root] = String(number + 1);
    recorder.visited.push(root);
    groups.push([root]);
    recorder.result = groups.map((ids) => `{${names(ids)}}`).join(", ");
    snap(recorder, {
      line: 2,
      note: `${title} — последняя свободная вершина списка, начинаем компоненту ${number + 1}.`,
      current: root,
      choice: manyChoice(
        `Кто окажется в одной компоненте с ${title}?`,
        vertexOptions(graph, free),
        partners,
        why,
        recorder.steps.length,
        { kind: "vertices", fixed: [root] },
      ),
    });
    for (const { id, edgeId, from } of entered) {
      recorder.groups[id] = number;
      recorder.labels[id] = String(number + 1);
      recorder.visited.push(id);
      groups[number].push(id);
      recorder.treeEdges.push(edgeId);
      recorder.result = groups.map((ids) => `{${names(ids)}}`).join(", ");
      snap(recorder, {
        line: 3,
        note: `Против стрелки ${edgeTitle(graph, id, from, true)} приходим в ${nameOf(graph, id)} — она в той же компоненте.`,
        current: id,
        activeEdge: edgeId,
      });
    }
  }
  snap(recorder, {
    line: 4,
    note: `Компонент сильной связности: ${groups.length}. Внутри каждой из любой вершины можно дойти до любой другой.`,
  });
  return finished(recorder);
}

interface LowLinkKind {
  isFound: (childLow: number, tin: number, isRoot: boolean) => boolean;
  ask: (vertex: string, child: string) => string;
  explain: (vertex: string, child: string, low: number, tin: number, isFound: boolean) => string;
}

const BRIDGE: LowLinkKind = {
  isFound: (childLow, tin) => childLow > tin,
  ask: (vertex, child) => `Ребро ${vertex} — ${child} — мост?`,
  explain: (vertex, child, low, tin, isFound) =>
    isFound
      ? `low[${child}] = ${low} больше tin[${vertex}] = ${tin}: из ${child} не вернуться выше без этого ребра, это мост.`
      : `low[${child}] = ${low} не больше tin[${vertex}] = ${tin}: есть обходной путь, это не мост.`,
};

const CUT_VERTEX: LowLinkKind = {
  isFound: (childLow, tin, isRoot) => !isRoot && childLow >= tin,
  ask: (vertex, child) => `Отделит ли удаление ${vertex} вершину ${child} от остальных?`,
  explain: (vertex, child, low, tin, isFound) =>
    isFound
      ? `low[${child}] = ${low} не меньше tin[${vertex}] = ${tin}: обойти ${vertex} нельзя, это точка сочленения.`
      : `low[${child}] = ${low} меньше tin[${vertex}] = ${tin}: из ${child} можно подняться выше в обход ${vertex}.`,
};

function runLowLinks(graph: Graph, kind: "bridges" | "points"): Trace {
  if (graph.vertices.length === 0) {
    return failed(EMPTY_GRAPH);
  }
  const rule = kind === "bridges" ? BRIDGE : CUT_VERTEX;
  const recorder = createRecorder(graph, "Стек вызовов");
  const tin: Record<string, number> = {};
  const low: Record<string, number> = {};
  const found: string[] = [];
  const stack: string[] = [];
  let time = 0;

  function show(id: string) {
    recorder.labels[id] = `${tin[id]}/${low[id]}`;
    recorder.structure = namesOf(graph, stack);
    recorder.frontier = stack.slice(0, -1);
  }

  function save(id: string, title: string) {
    if (!found.includes(id)) {
      found.push(id);
      recorder.result = recorder.result === "" ? title : recorder.result + ", " + title;
    }
  }

  function visit(id: string, parentEdge: string) {
    const name = nameOf(graph, id);
    const isRoot = parentEdge === "";
    let children = 0;
    time = time + 1;
    tin[id] = time;
    low[id] = time;
    stack.push(id);
    recorder.visited.push(id);
    show(id);
    snap(recorder, {
      line: 0,
      note: `Входим в ${name}: tin = low = ${time}.`,
      current: id,
      activeEdge: isRoot ? null : parentEdge,
    });
    for (const arc of arcsFrom(graph, id, true)) {
      const child = nameOf(graph, arc.to);
      if (arc.edge.id === parentEdge || tin[arc.to] > tin[id]) {
        continue;
      }
      if (tin[arc.to] !== undefined) {
        const before = low[id];
        const after = Math.min(before, tin[arc.to]);
        low[id] = after;
        show(id);
        snap(recorder, {
          line: 2,
          note: `${child} уже посещена, это обратное ребро: low[${name}] = min(${before}, tin[${child}] = ${tin[arc.to]}) = ${after}.`,
          current: id,
          activeEdge: arc.edge.id,
          choice: numberChoice(
            `Из ${name} есть обратное ребро в ${child}. Каким станет low[${name}]?`,
            after,
            [before, tin[arc.to], tin[id], low[arc.to]],
            `Берём минимум из low[${name}] = ${before} и tin[${child}] = ${tin[arc.to]}.`,
            recorder.steps.length,
          ),
        });
        continue;
      }
      children = children + 1;
      recorder.treeEdges.push(arc.edge.id);
      visit(arc.to, arc.edge.id);
      const before = low[id];
      low[id] = Math.min(before, low[arc.to]);
      show(id);
      snap(recorder, {
        line: 3,
        note: `Вернулись из ${child}: low[${name}] = min(${before}, low[${child}] = ${low[arc.to]}) = ${low[id]}.`,
        current: id,
        activeEdge: arc.edge.id,
      });
      if (kind === "points" && isRoot) {
        continue;
      }
      const isFound = rule.isFound(low[arc.to], tin[id], isRoot);
      const why = rule.explain(name, child, low[arc.to], tin[id], isFound);
      if (isFound) {
        save(
          kind === "bridges" ? arc.edge.id : id,
          kind === "bridges" ? edgeTitle(graph, id, arc.to, false) : name,
        );
      }
      snap(recorder, {
        line: 4,
        note: why,
        current: id,
        activeEdge: arc.edge.id,
        choice: yesNoChoice(rule.ask(name, child), isFound, why),
      });
    }
    if (kind === "points" && isRoot) {
      const isFound = children > 1;
      const why = isFound
        ? `Из корня ${name} обход уходил ${children} раза в разные части графа — без неё они распадутся.`
        : `У корня ${name} не больше одного ребёнка в дереве обхода — её удаление ничего не разорвёт.`;
      if (isFound) {
        save(id, name);
      }
      snap(recorder, {
        line: 5,
        note: why,
        current: id,
        choice: yesNoChoice(`${name} — корень обхода. Она точка сочленения?`, isFound, why),
      });
    }
    stack.pop();
    recorder.structure = namesOf(graph, stack);
    recorder.frontier = stack.slice(0, -1);
  }

  for (const id of sortedVertexIds(graph)) {
    if (tin[id] === undefined) {
      visit(id, "");
    }
  }

  const direction = graph.isDirected ? " Направление рёбер не учитываем." : "";
  if (found.length === 0) {
    recorder.result = "нет";
  }
  if (kind === "bridges") {
    recorder.treeEdges = found;
    recorder.visited = [];
  } else {
    recorder.treeEdges = [];
    recorder.visited = found;
  }
  const ending =
    kind === "bridges"
      ? { none: "Мостов нет: без любого ребра граф не распадётся.", some: "Мосты выделены" }
      : {
          none: "Точек сочленения нет: без любой вершины граф не распадётся.",
          some: "Точки сочленения выделены",
        };
  snap(recorder, {
    line: kind === "bridges" ? 5 : 6,
    note: (found.length === 0 ? ending.none : `${ending.some}, всего ${found.length}.`) + direction,
  });
  return finished(recorder);
}

export function runBridges(graph: Graph): Trace {
  return runLowLinks(graph, "bridges");
}

export function runCutVertices(graph: Graph): Trace {
  return runLowLinks(graph, "points");
}

export function runCycle(graph: Graph): Trace {
  if (graph.vertices.length === 0) {
    return failed(EMPTY_GRAPH);
  }
  const recorder = createRecorder(graph, "Текущий путь");
  const sign = graph.isDirected ? " → " : " — ";
  const path: string[] = [];
  const pathEdges: string[] = [];
  const closed = new Set<string>();

  function sync() {
    recorder.structure = namesOf(graph, path);
    recorder.frontier = path.slice(0, -1);
    recorder.visited = [...closed];
    recorder.treeEdges = pathEdges.slice();
  }

  function finish(from: string, edgeId: string): true {
    const start = path.indexOf(from);
    const cycle = path.slice(start);
    recorder.result = [...namesOf(graph, cycle), nameOf(graph, from)].join(sign);
    recorder.visited = cycle;
    recorder.frontier = [];
    recorder.treeEdges = [...pathEdges.slice(start), edgeId];
    snap(recorder, {
      line: 3,
      note: `${nameOf(graph, from)} уже в текущем пути — цикл замкнулся: ${recorder.result}.`,
      activeEdge: edgeId,
    });
    return true;
  }

  function visit(id: string, parentEdge: string): boolean {
    const name = nameOf(graph, id);
    path.push(id);
    sync();
    snap(recorder, {
      line: 1,
      note: `Заходим в ${name}, она теперь в текущем пути.`,
      current: id,
      activeEdge: parentEdge === "" ? null : parentEdge,
    });
    const loop = graph.edges.find((edge) => edge.source === id && edge.target === id);
    if (loop !== undefined) {
      return finish(id, loop.id);
    }
    for (const arc of arcsFrom(graph, id, false)) {
      if (arc.edge.id === parentEdge) {
        continue;
      }
      if (path.includes(arc.to)) {
        return finish(arc.to, arc.edge.id);
      }
      if (closed.has(arc.to)) {
        const why = `${nameOf(graph, arc.to)} уже закрыта: из неё всё просмотрено, и в текущем пути её нет. Цикла через это ребро нет.`;
        snap(recorder, {
          line: 4,
          note: why,
          current: id,
          activeEdge: arc.edge.id,
          choice: yesNoChoice(
            `Ребро ${edgeTitle(graph, id, arc.to, true)} ведёт в уже посещённую вершину. Оно замыкает цикл?`,
            false,
            why,
          ),
        });
        continue;
      }
      pathEdges.push(arc.edge.id);
      if (visit(arc.to, arc.edge.id)) {
        return true;
      }
      pathEdges.pop();
    }
    path.pop();
    closed.add(id);
    sync();
    snap(recorder, {
      line: 5,
      note: `Из ${name} цикла не нашлось — закрываем её и возвращаемся.`,
      current: path[path.length - 1] ?? id,
    });
    return false;
  }

  const hasCycle = sortedVertexIds(graph).some((id) => !closed.has(id) && visit(id, ""));
  if (!hasCycle) {
    recorder.result = "нет";
    recorder.treeEdges = [];
    snap(recorder, { line: 6, note: "Все вершины закрыты, замкнуться не удалось — циклов нет." });
  }
  if (recorder.steps.length > 1) {
    recorder.steps[1].choice = yesNoChoice(
      "Как думаете, есть ли в этом графе цикл?",
      hasCycle,
      hasCycle
        ? "Да. Смотрите, на каком ребре обход вернётся в вершину текущего пути."
        : "Нет. Обход закроет все вершины и ни разу не вернётся в текущий путь.",
    );
  }
  return finished(recorder);
}
