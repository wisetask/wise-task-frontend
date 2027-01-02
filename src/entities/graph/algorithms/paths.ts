import type { Graph } from "../model/types";
import { arcsFrom, hasNegativeWeight, weightNote, weightOf } from "./arcs";
import {
  createRecorder,
  failed,
  finished,
  nameOf,
  numberOptions,
  numberText,
  plusText,
  singleChoice,
  snap,
  sortedVertexIds,
  vertexOptions,
  type Choice,
  type Recorder,
  type Trace,
} from "./trace";

function distanceText(value: number): string {
  if (value === Infinity) {
    return "∞";
  }
  return String(value);
}

function fillTable(recorder: Recorder, distance: Record<string, number>) {
  const graph = recorder.graph;
  recorder.tableHead = ["Вершина", "d", "Откуда"];
  recorder.table = [];
  for (const id of sortedVertexIds(graph)) {
    recorder.table.push({
      id: id,
      cells: [nameOf(graph, id), distanceText(distance[id]), "—"],
      changed: false,
      done: false,
    });
  }
}

function updateRow(recorder: Recorder, id: string, value: number, from: string) {
  for (const row of recorder.table) {
    if (row.id === id) {
      row.cells[1] = distanceText(value);
      row.cells[2] = from === "" ? "—" : nameOf(recorder.graph, from);
      row.changed = true;
    }
  }
}

function markRowDone(recorder: Recorder, id: string) {
  for (const row of recorder.table) {
    if (row.id === id) {
      row.done = true;
    }
  }
}

function treeFromPrevious(previousEdge: Record<string, string>): string[] {
  const edges: string[] = [];
  for (const id in previousEdge) {
    edges.push(previousEdge[id]);
  }
  return edges;
}

function distancesSummary(graph: Graph, distance: Record<string, number>): string {
  const parts: string[] = [];
  for (const id of sortedVertexIds(graph)) {
    parts.push(nameOf(graph, id) + " = " + distanceText(distance[id]));
  }
  return parts.join(", ");
}

function hasVertex(graph: Graph, id: string): boolean {
  for (const vertex of graph.vertices) {
    if (vertex.id === id) {
      return true;
    }
  }
  return false;
}

function openVertices(graph: Graph, done: string[], distance: Record<string, number>): string[] {
  const open: string[] = [];
  for (const id of sortedVertexIds(graph)) {
    if (!done.includes(id) && distance[id] !== Infinity) {
      open.push(id);
    }
  }
  return open;
}

export function runDijkstra(graph: Graph, startId: string): Trace {
  if (!hasVertex(graph, startId)) {
    return failed("Выберите вершину, с которой начать.");
  }
  if (hasNegativeWeight(graph)) {
    return failed(
      "В графе есть рёбра с отрицательным весом — Дейкстра на таких ошибается. Попробуйте Беллмана — Форда.",
    );
  }
  const recorder = createRecorder(graph, "Кандидаты");
  const distance: Record<string, number> = {};
  const previousEdge: Record<string, string> = {};
  for (const vertex of graph.vertices) {
    distance[vertex.id] = Infinity;
  }
  distance[startId] = 0;
  fillTable(recorder, distance);
  updateRow(recorder, startId, 0, "");
  recorder.labels[startId] = "0";
  recorder.frontier = [startId];
  recorder.result = distancesSummary(graph, distance);
  snap(recorder, {
    line: 0,
    note:
      "Расстояние до " + nameOf(graph, startId) + " — 0, до остальных пока ∞." + weightNote(graph),
    current: startId,
  });

  let candidates = openVertices(graph, recorder.visited, distance);
  while (candidates.length > 0) {
    let best = candidates[0];
    for (const id of candidates) {
      if (distance[id] < distance[best]) {
        best = id;
      }
    }
    const open: string[] = [];
    for (const id of sortedVertexIds(graph)) {
      if (!recorder.visited.includes(id)) {
        open.push(id);
      }
    }
    let choice: Choice | null = null;
    if (candidates.length >= 3) {
      choice = singleChoice(
        "Какую вершину обработаем следующей?",
        vertexOptions(graph, open),
        candidates.filter((id) => distance[id] === distance[best]),
        "Берём необработанную вершину с наименьшим d — " +
          nameOf(graph, best) +
          " (d = " +
          distance[best] +
          "). Если таких несколько, подойдёт любая. Обработанные больше не трогаем, а до вершин с d = ∞ пока не дошли.",
        recorder.steps.length,
        { kind: "vertices" },
      );
    }
    recorder.frontier = candidates.slice();
    recorder.structure = [];
    for (const id of candidates) {
      recorder.structure.push(nameOf(graph, id) + ": " + distance[id]);
    }
    snap(recorder, {
      line: 2,
      note:
        "Наименьшее d среди необработанных у " +
        nameOf(graph, best) +
        " — " +
        distance[best] +
        ". Это расстояние уже окончательное.",
      current: best,
      choice: choice,
    });

    for (const arc of arcsFrom(graph, best, false)) {
      if (recorder.visited.includes(arc.to)) {
        continue;
      }
      const through = distance[best] + arc.weight;
      const before = distance[arc.to];
      const after = Math.min(before, through);
      let why =
        "d[" +
        nameOf(graph, best) +
        "] + w = " +
        distance[best] +
        plusText(arc.weight) +
        " = " +
        through +
        ", а сейчас d[" +
        nameOf(graph, arc.to) +
        "] = " +
        numberText(before) +
        ".";
      if (through < before) {
        why = why + " Новый путь короче — d станет " + through + ".";
      } else {
        why = why + " Новый путь не короче — d остаётся " + numberText(before) + ".";
      }
      const relaxChoice = singleChoice(
        "Каким станет d[" +
          nameOf(graph, arc.to) +
          "] после проверки ребра " +
          nameOf(graph, best) +
          " → " +
          nameOf(graph, arc.to) +
          "?",
        numberOptions(after, [before, through, arc.weight, distance[best]]),
        numberText(after),
        why,
        recorder.steps.length,
        { kind: "number" },
      );
      if (through < before) {
        distance[arc.to] = through;
        previousEdge[arc.to] = arc.edge.id;
        recorder.labels[arc.to] = String(through);
        recorder.treeEdges = treeFromPrevious(previousEdge);
        updateRow(recorder, arc.to, through, best);
        recorder.result = distancesSummary(graph, distance);
        snap(recorder, {
          line: 4,
          note:
            "Через " +
            nameOf(graph, best) +
            ": " +
            distance[best] +
            " + " +
            arc.weight +
            " = " +
            through +
            ", это меньше " +
            distanceText(before) +
            " — обновляем d[" +
            nameOf(graph, arc.to) +
            "].",
          current: best,
          activeEdge: arc.edge.id,
          choice: relaxChoice,
        });
      } else {
        snap(recorder, {
          line: 4,
          note:
            "Через " +
            nameOf(graph, best) +
            ": " +
            distance[best] +
            " + " +
            arc.weight +
            " = " +
            through +
            ", не меньше " +
            distanceText(before) +
            " — оставляем как есть.",
          current: best,
          activeEdge: arc.edge.id,
          choice: relaxChoice,
        });
      }
    }
    recorder.visited.push(best);
    markRowDone(recorder, best);
    snap(recorder, {
      line: 5,
      note: nameOf(graph, best) + " обработана, её d больше не изменится.",
      current: best,
    });
    candidates = openVertices(graph, recorder.visited, distance);
  }

  recorder.frontier = [];
  recorder.structure = [];
  recorder.result = distancesSummary(graph, distance);
  snap(recorder, {
    line: 6,
    note: "Необработанных достижимых вершин не осталось. Синие рёбра — дерево кратчайших путей.",
  });
  return finished(recorder);
}

export function runBellmanFord(graph: Graph, startId: string): Trace {
  if (!hasVertex(graph, startId)) {
    return failed("Выберите вершину, с которой начать.");
  }
  const recorder = createRecorder(graph, "Раунд");
  const distance: Record<string, number> = {};
  const previousEdge: Record<string, string> = {};
  for (const vertex of graph.vertices) {
    distance[vertex.id] = Infinity;
  }
  distance[startId] = 0;
  fillTable(recorder, distance);
  updateRow(recorder, startId, 0, "");
  recorder.labels[startId] = "0";
  recorder.visited = [startId];
  recorder.result = distancesSummary(graph, distance);
  snap(recorder, {
    line: 0,
    note: "Расстояние до " + nameOf(graph, startId) + " — 0, до остальных пока ∞.",
    current: startId,
  });

  const rounds = graph.vertices.length - 1;
  for (let round = 1; round <= rounds; round++) {
    let changed = false;
    recorder.structure = [round + " из " + rounds];
    snap(recorder, {
      line: 1,
      note: "Раунд " + round + ": проходим по всем рёбрам и пытаемся улучшить расстояния.",
    });
    for (const edge of graph.edges) {
      if (edge.source === edge.target) {
        continue;
      }
      const ends = graph.isDirected
        ? [[edge.source, edge.target]]
        : [
            [edge.source, edge.target],
            [edge.target, edge.source],
          ];
      for (const pair of ends) {
        const from = pair[0];
        const to = pair[1];
        if (distance[from] === Infinity) {
          continue;
        }
        const through = distance[from] + weightOf(graph, edge);
        if (through < distance[to]) {
          const before = distance[to];
          const improveChoice = singleChoice(
            "Каким станет d[" +
              nameOf(graph, to) +
              "] после ребра " +
              nameOf(graph, from) +
              " → " +
              nameOf(graph, to) +
              "?",
            numberOptions(through, [before, distance[from], weightOf(graph, edge)]),
            numberText(through),
            "d[" +
              nameOf(graph, from) +
              "] + w = " +
              distance[from] +
              plusText(weightOf(graph, edge)) +
              " = " +
              through +
              " — меньше, чем " +
              numberText(before) +
              ", поэтому d[" +
              nameOf(graph, to) +
              "] = " +
              through +
              ".",
            recorder.steps.length,
            { kind: "number" },
          );
          distance[to] = through;
          previousEdge[to] = edge.id;
          recorder.labels[to] = String(through);
          if (!recorder.visited.includes(to)) {
            recorder.visited.push(to);
          }
          recorder.treeEdges = treeFromPrevious(previousEdge);
          updateRow(recorder, to, through, from);
          recorder.result = distancesSummary(graph, distance);
          changed = true;
          snap(recorder, {
            line: 3,
            note:
              nameOf(graph, from) +
              " → " +
              nameOf(graph, to) +
              ": " +
              distance[from] +
              " + " +
              weightOf(graph, edge) +
              " = " +
              through +
              " < " +
              distanceText(before) +
              " — улучшаем.",
            current: to,
            activeEdge: edge.id,
            choice: improveChoice,
          });
        }
      }
    }
    if (!changed) {
      snap(recorder, {
        line: 4,
        note:
          "За раунд " +
          round +
          " ничего не изменилось — дальше тоже не изменится, останавливаемся.",
      });
      break;
    }
  }

  for (const edge of graph.edges) {
    if (edge.source === edge.target) {
      continue;
    }
    const from = edge.source;
    const to = edge.target;
    if (distance[from] !== Infinity && distance[from] + weightOf(graph, edge) < distance[to]) {
      snap(recorder, {
        line: 5,
        note:
          "Ребро " +
          nameOf(graph, from) +
          " → " +
          nameOf(graph, to) +
          " всё ещё улучшает путь — в графе есть цикл отрицательного веса, кратчайших путей нет.",
        activeEdge: edge.id,
      });
      return finished(recorder);
    }
  }
  recorder.structure = [];
  snap(recorder, {
    line: 6,
    note: "Готово: d у вершин — кратчайшие расстояния, даже с отрицательными весами.",
  });
  return finished(recorder);
}
