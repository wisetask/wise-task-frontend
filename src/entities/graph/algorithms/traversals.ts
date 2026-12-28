import type { Graph } from "../model/types";
import { arcsFrom, type Arc } from "./arcs";
import {
  addOnce,
  createRecorder,
  failed,
  manyChoice,
  finished,
  nameOf,
  namesOf,
  removeFrom,
  singleChoice,
  snap,
  sortedVertexIds,
  vertexOptions,
  yesNoChoice,
  type Choice,
  type Trace,
  type TraceStep,
} from "./trace";

function neighbourIds(graph: Graph, id: string, undirected: boolean): string[] {
  const ids: string[] = [];
  for (const arc of arcsFrom(graph, id, undirected)) {
    addOnce(ids, arc.to);
  }
  return ids;
}

function joinNames(graph: Graph, ids: string[]): string {
  return namesOf(graph, ids).join(", ");
}

function hasVertex(graph: Graph, id: string): boolean {
  for (const vertex of graph.vertices) {
    if (vertex.id === id) {
      return true;
    }
  }
  return false;
}

function unreachedText(graph: Graph, visited: string[]): string {
  const left: string[] = [];
  for (const id of sortedVertexIds(graph)) {
    if (!visited.includes(id)) {
      left.push(nameOf(graph, id));
    }
  }
  if (left.length === 0) {
    return "";
  }
  return " Не достигли: " + left.join(", ") + " — до них нет пути из стартовой вершины.";
}

export function runBfs(graph: Graph, startId: string): Trace {
  if (!hasVertex(graph, startId)) {
    return failed("Выберите вершину, с которой начать.");
  }
  const recorder = createRecorder(graph, "Очередь");
  const queue: string[] = [startId];
  const order: string[] = [];
  const distance: Record<string, number> = {};
  distance[startId] = 0;
  recorder.visited.push(startId);
  recorder.frontier.push(startId);
  recorder.labels[startId] = "0";
  recorder.structure = namesOf(graph, queue);
  snap(recorder, {
    line: 0,
    note: "Кладём " + nameOf(graph, startId) + " в очередь и отмечаем: расстояние до неё 0.",
    current: startId,
  });

  while (queue.length > 0) {
    const head = queue[0];
    const neighbours = neighbourIds(graph, head, false);
    const fresh: string[] = [];
    const old: string[] = [];
    for (const id of neighbours) {
      if (recorder.visited.includes(id)) {
        old.push(id);
      } else {
        fresh.push(id);
      }
    }
    let choice: Choice | null = null;
    if (neighbours.length > 0) {
      let why = "Все соседи " + nameOf(graph, head) + " уже отмечены — в очередь никто не попадёт.";
      if (fresh.length > 0) {
        why = "Попадут ещё не отмеченные соседи: " + joinNames(graph, fresh) + ".";
        if (old.length > 0) {
          let marked = " уже отмечены — второй раз их в очередь не кладём.";
          if (old.length === 1) {
            marked = " уже отмечена — второй раз её в очередь не кладём.";
          }
          why = why + " " + joinNames(graph, old) + marked;
        }
      }
      choice = manyChoice(
        "Какие вершины попадут в очередь, когда разберём соседей " + nameOf(graph, head) + "?",
        vertexOptions(graph, neighbours),
        fresh,
        why,
        recorder.steps.length,
        { kind: "vertices" },
      );
    }
    queue.shift();
    removeFrom(recorder.frontier, head);
    order.push(head);
    recorder.structure = namesOf(graph, queue);
    recorder.result = namesOf(graph, order).join(", ");
    snap(recorder, {
      line: 2,
      note: "Берём " + nameOf(graph, head) + " из начала очереди и смотрим её соседей.",
      current: head,
      choice: choice,
    });

    for (const arc of arcsFrom(graph, head, false)) {
      if (recorder.visited.includes(arc.to)) {
        snap(recorder, {
          line: 3,
          note: nameOf(graph, arc.to) + " уже отмечена — второй раз в очередь не кладём.",
          current: head,
          activeEdge: arc.edge.id,
        });
        continue;
      }
      distance[arc.to] = distance[head] + 1;
      recorder.visited.push(arc.to);
      recorder.frontier.push(arc.to);
      recorder.treeEdges.push(arc.edge.id);
      recorder.labels[arc.to] = String(distance[arc.to]);
      queue.push(arc.to);
      recorder.structure = namesOf(graph, queue);
      snap(recorder, {
        line: 4,
        note:
          nameOf(graph, arc.to) +
          " встречаем впервые: отмечаем, расстояние " +
          distance[arc.to] +
          ", ставим в конец очереди.",
        current: head,
        activeEdge: arc.edge.id,
      });
    }
  }

  snap(recorder, {
    line: 5,
    note:
      "Очередь пуста — обход закончен. Числа у вершин — наименьшее число рёбер от " +
      nameOf(graph, startId) +
      "." +
      unreachedText(graph, recorder.visited),
  });
  return finished(recorder);
}

interface Frame {
  id: string;
  arcs: Arc[];
  index: number;
}

export function runDfs(graph: Graph, startId: string): Trace {
  if (!hasVertex(graph, startId)) {
    return failed("Выберите вершину, с которой начать.");
  }
  const recorder = createRecorder(graph, "Стек вызовов");
  const stack: Frame[] = [];
  let counter = 0;
  let wentBack = false;

  function syncStack() {
    const ids: string[] = [];
    for (const frame of stack) {
      ids.push(frame.id);
    }
    recorder.structure = namesOf(graph, ids);
    recorder.frontier = ids.slice(0, ids.length - 1);
  }

  function enter(id: string) {
    counter = counter + 1;
    recorder.visited.push(id);
    recorder.labels[id] = String(counter);
    stack.push({ id: id, arcs: arcsFrom(graph, id, false), index: 0 });
    recorder.result = namesOf(graph, recorder.visited).join(", ");
    syncStack();
  }

  enter(startId);
  snap(recorder, {
    line: 0,
    note: "Входим в " + nameOf(graph, startId) + " — она посещена первой.",
    current: startId,
  });

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.index < frame.arcs.length) {
      const arc = frame.arcs[frame.index];
      frame.index = frame.index + 1;
      if (recorder.visited.includes(arc.to)) {
        snap(recorder, {
          line: 3,
          note: nameOf(graph, arc.to) + " уже посещена — туда не идём.",
          current: frame.id,
          activeEdge: arc.edge.id,
        });
        continue;
      }
      const unseen: string[] = [];
      for (const id of sortedVertexIds(graph)) {
        if (!recorder.visited.includes(id)) {
          unseen.push(id);
        }
      }
      let choice: Choice | null = null;
      if (unseen.length >= 2) {
        let why =
          "Из " +
          nameOf(graph, frame.id) +
          " идём в первую по порядку ещё не посещённую соседку — " +
          nameOf(graph, arc.to) +
          ".";
        if (wentBack) {
          why =
            "Из тупика вернулись по стеку в " +
            nameOf(graph, frame.id) +
            " — у неё нашлась непосещённая соседка " +
            nameOf(graph, arc.to) +
            ".";
        }
        choice = singleChoice(
          "Какая вершина будет посещена следующей? Соседей берём по порядку номеров.",
          vertexOptions(graph, unseen),
          arc.to,
          why,
          recorder.steps.length,
          { kind: "vertices" },
        );
      }
      wentBack = false;
      recorder.treeEdges.push(arc.edge.id);
      enter(arc.to);
      snap(recorder, {
        line: 3,
        note:
          "Из " +
          nameOf(graph, frame.id) +
          " идём вглубь в " +
          nameOf(graph, arc.to) +
          " — она посещена " +
          recorder.labels[arc.to] +
          "-й.",
        current: arc.to,
        activeEdge: arc.edge.id,
        choice: choice,
      });
      continue;
    }
    stack.pop();
    wentBack = true;
    syncStack();
    if (stack.length > 0) {
      const back = stack[stack.length - 1].id;
      snap(recorder, {
        line: 4,
        note:
          "У " +
          nameOf(graph, frame.id) +
          " больше нет непосещённых соседей — возвращаемся в " +
          nameOf(graph, back) +
          ".",
        current: back,
      });
    }
  }

  snap(recorder, {
    line: 5,
    note:
      "Стек пуст — обход закончен. Числа у вершин — порядок, в котором мы в них вошли." +
      unreachedText(graph, recorder.visited),
  });
  return finished(recorder);
}

function reachable(graph: Graph, startId: string): string[] {
  const seen: string[] = [startId];
  const queue: string[] = [startId];
  while (queue.length > 0) {
    const head = queue[0];
    queue.shift();
    for (const id of neighbourIds(graph, head, true)) {
      if (!seen.includes(id)) {
        seen.push(id);
        queue.push(id);
      }
    }
  }
  const sorted: string[] = [];
  for (const id of sortedVertexIds(graph)) {
    if (seen.includes(id)) {
      sorted.push(id);
    }
  }
  return sorted;
}

export function runComponents(graph: Graph): Trace {
  if (graph.vertices.length === 0) {
    return failed("Поставьте хотя бы одну вершину.");
  }
  const recorder = createRecorder(graph, "Очередь");
  const groups: string[][] = [];

  function groupsText(): string {
    const parts: string[] = [];
    for (let i = 0; i < groups.length; i++) {
      parts.push(i + 1 + ": " + namesOf(graph, groups[i]).join(", "));
    }
    return parts.join("; ");
  }

  for (const startId of sortedVertexIds(graph)) {
    if (recorder.visited.includes(startId)) {
      continue;
    }
    const number = groups.length + 1;
    const left: string[] = [];
    for (const id of sortedVertexIds(graph)) {
      if (!recorder.visited.includes(id)) {
        left.push(id);
      }
    }
    const members = reachable(graph, startId);
    const others: string[] = [];
    for (const id of left) {
      if (id !== startId) {
        others.push(id);
      }
    }
    const partners: string[] = [];
    for (const id of members) {
      if (id !== startId) {
        partners.push(id);
      }
    }
    let why =
      "Из " +
      nameOf(graph, startId) +
      " никуда не уйти — это отдельная компонента из одной вершины.";
    if (partners.length > 0) {
      why =
        "В компоненту попадает всё, до чего можно дойти из " +
        nameOf(graph, startId) +
        " по рёбрам: " +
        joinNames(graph, partners) +
        ".";
    }
    let choice: Choice | null = null;
    if (others.length >= 1) {
      choice = manyChoice(
        "Какие вершины войдут в компоненту " + number + " вместе с " + nameOf(graph, startId) + "?",
        vertexOptions(graph, others),
        partners,
        why,
        recorder.steps.length,
        { kind: "vertices", fixed: [startId] },
      );
    }
    const group: string[] = [startId];
    groups.push(group);
    recorder.visited.push(startId);
    recorder.labels[startId] = String(number);
    const queue: string[] = [startId];
    recorder.frontier = queue.slice();
    recorder.structure = namesOf(graph, queue);
    recorder.result = groupsText();
    snap(recorder, {
      line: 1,
      note: nameOf(graph, startId) + " ещё не отмечена — начинаем компоненту " + number + ".",
      current: startId,
      choice: choice,
    });
    while (queue.length > 0) {
      const head = queue[0];
      queue.shift();
      for (const arc of arcsFrom(graph, head, true)) {
        if (recorder.visited.includes(arc.to)) {
          continue;
        }
        recorder.visited.push(arc.to);
        recorder.treeEdges.push(arc.edge.id);
        recorder.labels[arc.to] = String(number);
        group.push(arc.to);
        queue.push(arc.to);
        recorder.frontier = queue.slice();
        recorder.structure = namesOf(graph, queue);
        recorder.result = groupsText();
        snap(recorder, {
          line: 2,
          note:
            "Из " +
            nameOf(graph, head) +
            " достаём до " +
            nameOf(graph, arc.to) +
            " — она тоже в компоненте " +
            number +
            ".",
          current: head,
          activeEdge: arc.edge.id,
        });
      }
    }
    recorder.frontier = [];
    recorder.structure = [];
  }

  recorder.result = groupsText();
  let ending = "Всё отмечено. Компонент связности: " + groups.length + ".";
  if (graph.isDirected) {
    ending = ending + " Направление рёбер не учитываем — это компоненты слабой связности.";
  }
  snap(recorder, { line: 3, note: ending });
  return finished(recorder);
}

function listOrDash(names: string[]): string {
  if (names.length === 0) {
    return "—";
  }
  return names.join(", ");
}

function askBipartite(steps: TraceStep[], answer: boolean) {
  if (steps.length < 2) {
    return;
  }
  let why =
    "Да: вершины делятся на две доли, и каждое ребро идёт из одной доли в другую. Так бывает, когда в графе нет циклов нечётной длины.";
  if (!answer) {
    why =
      "Нет: в графе есть цикл нечётной длины — его вершины не раскрасить в два цвета так, чтобы соседи были разными. Посмотрите, где алгоритм споткнётся.";
  }
  steps[1].choice = yesNoChoice("Как думаете, этот граф двудольный?", answer, why);
}

export function runBipartite(graph: Graph): Trace {
  if (graph.vertices.length === 0) {
    return failed("Поставьте хотя бы одну вершину.");
  }
  const recorder = createRecorder(graph, "Очередь");
  const part: Record<string, string> = {};
  const parentEdge: Record<string, string> = {};

  function partsText(): string {
    const first: string[] = [];
    const second: string[] = [];
    for (const id of sortedVertexIds(graph)) {
      if (part[id] === "1") {
        first.push(nameOf(graph, id));
      } else if (part[id] === "2") {
        second.push(nameOf(graph, id));
      }
    }
    return "Доля 1: " + listOrDash(first) + "; доля 2: " + listOrDash(second);
  }

  for (const startId of sortedVertexIds(graph)) {
    if (part[startId] !== undefined) {
      continue;
    }
    part[startId] = "1";
    recorder.labels[startId] = "1";
    recorder.visited.push(startId);
    const queue: string[] = [startId];
    recorder.frontier = queue.slice();
    recorder.structure = namesOf(graph, queue);
    recorder.result = partsText();
    snap(recorder, {
      line: 0,
      note: nameOf(graph, startId) + " ещё не покрашена — кладём её в долю 1.",
      current: startId,
    });
    while (queue.length > 0) {
      const head = queue[0];
      queue.shift();
      recorder.frontier = queue.slice();
      recorder.structure = namesOf(graph, queue);
      snap(recorder, {
        line: 1,
        note: "Берём " + nameOf(graph, head) + " из очереди, она в доле " + part[head] + ".",
        current: head,
      });
      for (const arc of arcsFrom(graph, head, true)) {
        const other = part[head] === "1" ? "2" : "1";
        if (part[arc.to] === undefined) {
          part[arc.to] = other;
          parentEdge[arc.to] = arc.edge.id;
          recorder.labels[arc.to] = other;
          recorder.visited.push(arc.to);
          recorder.treeEdges.push(arc.edge.id);
          queue.push(arc.to);
          recorder.frontier = queue.slice();
          recorder.structure = namesOf(graph, queue);
          recorder.result = partsText();
          snap(recorder, {
            line: 3,
            note: nameOf(graph, arc.to) + " ещё не покрашена — кладём в долю " + other + ".",
            current: head,
            activeEdge: arc.edge.id,
          });
          continue;
        }
        if (parentEdge[head] === arc.edge.id) {
          continue;
        }
        const conflict = part[arc.to] === part[head];
        const conflictChoice: Choice = {
          kind: "options",
          fixed: [],
          question:
            nameOf(graph, arc.to) +
            " уже в доле " +
            part[arc.to] +
            ", а " +
            nameOf(graph, head) +
            " — в доле " +
            part[head] +
            ". Есть ли конфликт на ребре " +
            nameOf(graph, head) +
            " — " +
            nameOf(graph, arc.to) +
            "?",
          options: [
            { id: "yes", label: "Да, конфликт" },
            { id: "no", label: "Нет, всё в порядке" },
          ],
          answers: [conflict ? "yes" : "no"],
          multiple: false,
          why: conflict
            ? "Концы ребра в одной доле — так быть не должно. Значит, граф не двудольный."
            : "Концы ребра в разных долях — именно так и должно быть.",
        };
        if (!conflict) {
          snap(recorder, {
            line: 4,
            note:
              nameOf(graph, arc.to) +
              " уже в доле " +
              part[arc.to] +
              ", а " +
              nameOf(graph, head) +
              " — в доле " +
              part[head] +
              ": концы ребра в разных долях, всё в порядке.",
            current: head,
            activeEdge: arc.edge.id,
            choice: conflictChoice,
          });
          continue;
        }
        recorder.result = partsText();
        snap(recorder, {
          line: 4,
          note:
            "Ребро " +
            nameOf(graph, head) +
            " — " +
            nameOf(graph, arc.to) +
            " соединяет вершины одной доли. Граф не двудольный: в нём есть цикл нечётной длины.",
          current: head,
          activeEdge: arc.edge.id,
          choice: conflictChoice,
        });
        askBipartite(recorder.steps, false);
        return finished(recorder);
      }
    }
  }
  recorder.frontier = [];
  recorder.structure = [];
  recorder.result = partsText();
  snap(recorder, {
    line: 5,
    note: "Конфликтов нет — граф двудольный. Любое ребро идёт из доли 1 в долю 2.",
  });
  askBipartite(recorder.steps, true);
  return finished(recorder);
}
