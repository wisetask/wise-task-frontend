import type { Graph } from "../model/types";
import { arcsFrom } from "./arcs";
import {
  createRecorder,
  failed,
  finished,
  nameOf,
  namesOf,
  numberChoice,
  singleChoice,
  snap,
  sortedVertexIds,
  vertexOptions,
  type Trace,
} from "./trace";

export function runColoring(graph: Graph): Trace {
  const ids = sortedVertexIds(graph);
  if (ids.length === 0) {
    return failed("Поставьте хотя бы одну вершину.");
  }
  if (graph.edges.some((edge) => edge.source === edge.target)) {
    return failed("В графе есть петля: вершина соседствует сама с собой, раскрасить её нельзя.");
  }
  const recorder = createRecorder(graph, "");
  const near = new Map(
    ids.map((id) => [id, [...new Set(arcsFrom(graph, id, true).map((arc) => arc.to))]]),
  );
  const color: Record<string, number> = {};
  const neighbours = (id: string) => near.get(id) ?? [];
  const usedNear = (id: string) =>
    new Set(neighbours(id).flatMap((item) => (color[item] === undefined ? [] : [color[item]])));

  function fillTable() {
    recorder.table = ids.map((id) => {
      const before = recorder.table.find((row) => row.id === id);
      const cells = [
        nameOf(graph, id),
        String(usedNear(id).size),
        String(neighbours(id).length),
        color[id] === undefined ? "—" : String(color[id]),
      ];
      const isChanged = before !== undefined && before.cells.join() !== cells.join();
      return { id, cells, changed: isChanged, done: color[id] !== undefined };
    });
  }

  recorder.tableHead = ["Вершина", "Насыщ.", "Степень", "Цвет"];
  fillTable();
  snap(recorder, {
    line: 0,
    note: "Насыщенность вершины — сколько разных цветов уже есть у её соседей. Пока у всех 0.",
  });

  let left = ids.slice();
  while (left.length > 0) {
    const best = left.reduce((first, second) => {
      const saturation = usedNear(second).size - usedNear(first).size;
      const degree = neighbours(second).length - neighbours(first).length;
      return saturation > 0 || (saturation === 0 && degree > 0) ? second : first;
    });
    const name = nameOf(graph, best);
    const taken = usedNear(best);
    const reason = `У ${name} насыщенность ${taken.size} и степень ${neighbours(best).length}`;
    recorder.frontier = neighbours(best).filter((id) => color[id] === undefined);
    snap(recorder, {
      line: 2,
      note: `${reason} — красим её.`,
      current: best,
      choice: singleChoice(
        "Какую вершину красим следующей?",
        vertexOptions(graph, left),
        best,
        `${reason}. Берём наибольшую насыщенность, при равной — наибольшую степень, затем меньший номер.`,
        recorder.steps.length,
        { kind: "vertices" },
      ),
    });
    let free = 1;
    while (taken.has(free)) {
      free = free + 1;
    }
    color[best] = free;
    left = left.filter((id) => id !== best);
    recorder.frontier = [];
    recorder.visited.push(best);
    recorder.labels[best] = String(free);
    recorder.groups[best] = free - 1;
    recorder.result = "цветов: " + Math.max(...Object.values(color));
    fillTable();
    const colored = neighbours(best).filter((id) => id !== best && color[id] !== undefined);
    const busy =
      colored.length === 0
        ? "Соседи ещё не покрашены"
        : `У соседей (${namesOf(graph, colored).join(", ")}) заняты цвета ${[...taken].sort().join(", ")}`;
    snap(recorder, {
      line: 3,
      note: `${busy} — ${name} получает цвет ${free}.`,
      current: best,
      choice: numberChoice(
        `Какой цвет получит ${name}?`,
        free,
        [1, 2, 3, free + 1],
        `${busy}. Наименьший свободный — ${free}.`,
        recorder.steps.length,
      ),
    });
  }
  const total = Math.max(...Object.values(color));
  snap(recorder, {
    line: 4,
    note: `Все вершины покрашены, цветов ${total}. Алгоритм жадный: иногда он берёт цветов больше, чем минимально нужно.`,
  });
  return finished(recorder);
}
