import type { Edge, Graph } from "../model/types";
import { hasNegativeWeight, weightNote, weightOf } from "./arcs";
import {
  compareNames,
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
  type Trace,
} from "./trace";

interface Move {
  edge: Edge;
  from: string;
  to: string;
  rest: number;
  isBack: boolean;
}

export function runMaxFlow(graph: Graph, startId: string, finishId: string): Trace {
  const ids = sortedVertexIds(graph);
  if (!graph.isDirected) {
    return failed("Поток считают в ориентированном графе. Сделайте граф ориентированным.");
  }
  if (!ids.includes(startId) || !ids.includes(finishId) || startId === finishId) {
    return failed("Выберите две разные вершины: исток и сток.");
  }
  if (hasNegativeWeight(graph)) {
    return failed("Пропускная способность не бывает отрицательной. Поправьте веса рёбер.");
  }
  const recorder = createRecorder(graph, "Увеличивающий путь");
  const flow: Record<string, number> = {};
  let total = 0;

  function showFlow() {
    for (const edge of graph.edges) {
      recorder.edgeLabels[edge.id] = `${flow[edge.id]}/${weightOf(graph, edge)}`;
    }
    recorder.result = String(total);
  }

  function movesFrom(id: string): Move[] {
    const moves: Move[] = [];
    for (const edge of graph.edges) {
      if (edge.source === edge.target) {
        continue;
      }
      if (edge.source === id) {
        const rest = weightOf(graph, edge) - flow[edge.id];
        moves.push({ edge, from: id, to: edge.target, rest, isBack: false });
      } else if (edge.target === id) {
        moves.push({ edge, from: id, to: edge.source, rest: flow[edge.id], isBack: true });
      }
    }
    return moves
      .filter((move) => move.rest > 0)
      .sort((first, second) => compareNames(nameOf(graph, first.to), nameOf(graph, second.to)));
  }

  function explore(): Map<string, Move | null> {
    const came = new Map<string, Move | null>([[startId, null]]);
    for (const id of came.keys()) {
      for (const move of movesFrom(id)) {
        if (!came.has(move.to)) {
          came.set(move.to, move);
        }
      }
    }
    return came;
  }

  function pathTo(came: Map<string, Move | null>): Move[] {
    const path: Move[] = [];
    let move = came.get(finishId) ?? null;
    while (move !== null) {
      path.unshift(move);
      move = came.get(move.from) ?? null;
    }
    return path;
  }

  for (const edge of graph.edges) {
    flow[edge.id] = 0;
  }
  recorder.tableHead = ["№", "Путь", "Поток"];
  recorder.labels[startId] = "исток";
  recorder.labels[finishId] = "сток";
  showFlow();
  snap(recorder, {
    line: 0,
    note:
      "На рёбрах «поток / пропускная способность». Пока нигде ничего не течёт." + weightNote(graph),
  });

  let came = explore();
  while (came.has(finishId)) {
    const path = pathTo(came);
    const stops = [startId, ...path.map((move) => move.to)];
    const route = namesOf(graph, stops).join(" → ");
    const back = path.filter((move) => move.isBack);
    const rests = path.map((move) => move.rest);
    const amount = Math.min(...rests);
    recorder.frontier = stops;
    recorder.treeEdges = path.map((move) => move.edge.id);
    recorder.structure = namesOf(graph, stops);
    snap(recorder, {
      line: 2,
      note:
        `Обход в ширину нашёл путь ${route}.` +
        (back.length > 0
          ? ` По ребру ${edgeTitle(graph, back[0].edge.source, back[0].edge.target, true)} идём назад: часть потока с него снимем.`
          : ""),
    });
    for (const move of path) {
      flow[move.edge.id] = flow[move.edge.id] + (move.isBack ? -amount : amount);
    }
    total = total + amount;
    showFlow();
    const number = String(recorder.table.length + 1);
    recorder.table.push({
      id: "path-" + number,
      cells: [number, route, "+" + amount],
      changed: true,
      done: false,
    });
    snap(recorder, {
      line: 4,
      note: `Свободного места на пути: ${rests.join(", ")}. Наименьшее ${amount} — на столько и увеличиваем, всего ${total}.`,
      choice: numberChoice(
        `На сколько можно увеличить поток по пути ${route}?`,
        amount,
        [...rests, amount + 1, total],
        `Остатки на рёбрах пути: ${rests.join(", ")}. Больше наименьшего не пройдёт.`,
        recorder.steps.length,
      ),
    });
    came = explore();
  }

  const side = ids.filter((id) => came.has(id));
  const cut = graph.edges.filter((edge) => came.has(edge.source) && !came.has(edge.target));
  recorder.frontier = [];
  recorder.structure = [];
  recorder.visited = side;
  recorder.treeEdges = cut.map((edge) => edge.id);
  const cutText = cut.map((edge) => edgeTitle(graph, edge.source, edge.target, true)).join(", ");
  recorder.result = `${total}, минимальный разрез: ${cutText === "" ? "пуст" : cutText}`;
  snap(recorder, {
    line: 5,
    note: `До стока больше не дойти. Наибольший поток ${total} равен пропускной способности выделенного разреза.`,
    choice: manyChoice(
      "До каких вершин из истока ещё можно дойти по свободным рёбрам?",
      vertexOptions(
        graph,
        ids.filter((id) => id !== startId),
      ),
      side.filter((id) => id !== startId),
      "Эти вершины остаются на стороне истока, а заполненные рёбра наружу образуют минимальный разрез.",
      recorder.steps.length,
      { kind: "vertices", fixed: [startId] },
    ),
  });
  return finished(recorder);
}
