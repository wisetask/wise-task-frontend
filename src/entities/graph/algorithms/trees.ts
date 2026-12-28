import type { Edge, Graph } from "../model/types";
import { arcsFrom, weightNote, weightOf } from "./arcs";
import {
  compareNames,
  createRecorder,
  edgeTitle,
  failed,
  finished,
  manyChoice,
  nameOf,
  namesOf,
  singleChoice,
  snap,
  sortedVertexIds,
  vertexOptions,
  type Choice,
  type ChoiceOption,
  type Trace,
} from "./trace";

interface Candidate {
  edge: Edge;
  from: string;
  to: string;
  weight: number;
  title: string;
}

function compareCandidates(first: Candidate, second: Candidate): number {
  if (first.weight !== second.weight) {
    return first.weight - second.weight;
  }
  return compareNames(first.title, second.title);
}

function hasVertex(graph: Graph, id: string): boolean {
  for (const vertex of graph.vertices) {
    if (vertex.id === id) {
      return true;
    }
  }
  return false;
}

function primCandidates(graph: Graph, inTree: string[]): Candidate[] {
  const candidates: Candidate[] = [];
  for (const id of inTree) {
    for (const arc of arcsFrom(graph, id, true)) {
      if (inTree.includes(arc.to)) {
        continue;
      }
      candidates.push({
        edge: arc.edge,
        from: id,
        to: arc.to,
        weight: arc.weight,
        title: edgeTitle(graph, id, arc.to, false),
      });
    }
  }
  candidates.sort(compareCandidates);
  return candidates;
}

function nearTreeOptions(graph: Graph, inTree: string[], treeEdges: string[]): ChoiceOption[] {
  const options: ChoiceOption[] = [];
  const used: string[] = [];
  for (const id of inTree) {
    for (const arc of arcsFrom(graph, id, true)) {
      if (treeEdges.includes(arc.edge.id) || used.includes(arc.edge.id)) {
        continue;
      }
      used.push(arc.edge.id);
      options.push({
        id: arc.edge.id,
        label: edgeTitle(graph, id, arc.to, false) + " (" + arc.weight + ")",
      });
    }
  }
  return options;
}

function edgesWord(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return "рёбер";
  }
  if (last === 1) {
    return "ребро";
  }
  if (last >= 2 && last <= 4) {
    return "ребра";
  }
  return "рёбер";
}

export function runPrim(graph: Graph, startId: string): Trace {
  if (!hasVertex(graph, startId)) {
    return failed("Выберите вершину, с которой начать.");
  }
  const recorder = createRecorder(graph, "Рёбра наружу");
  let total = 0;
  recorder.visited.push(startId);
  recorder.result = "Вес дерева: 0";
  let intro = "Начинаем дерево с " + nameOf(graph, startId) + "." + weightNote(graph);
  if (graph.isDirected) {
    intro = intro + " Направление рёбер не учитываем: остов строят по неориентированному графу.";
  }
  snap(recorder, { line: 0, note: intro, current: startId });

  let candidates = primCandidates(graph, recorder.visited);
  while (candidates.length > 0) {
    const best = candidates[0];
    const choice = singleChoice(
      "Какое ребро добавим в дерево?",
      nearTreeOptions(graph, recorder.visited, recorder.treeEdges),
      candidates
        .filter((candidate) => candidate.weight === best.weight)
        .map((candidate) => candidate.edge.id),
      "Подходят только рёбра, у которых один конец в дереве, а другой снаружи; из них берём самое лёгкое — " +
        best.title +
        " с весом " +
        best.weight +
        ". Если таких несколько, подойдёт любое. Ребро между двумя вершинами дерева замкнуло бы цикл.",
      recorder.steps.length,
      { kind: "edges" },
    );
    recorder.structure = [];
    recorder.frontier = [];
    for (const candidate of candidates) {
      recorder.structure.push(candidate.title + ": " + candidate.weight);
      if (!recorder.frontier.includes(candidate.to)) {
        recorder.frontier.push(candidate.to);
      }
    }
    snap(recorder, {
      line: 2,
      note:
        "Самое лёгкое ребро, ведущее из дерева наружу, — " +
        best.title +
        " с весом " +
        best.weight +
        ".",
      activeEdge: best.edge.id,
      choice: choice,
    });
    recorder.treeEdges.push(best.edge.id);
    recorder.visited.push(best.to);
    total = total + best.weight;
    recorder.result = "Вес дерева: " + total;
    snap(recorder, {
      line: 3,
      note: "Добавляем ребро и вершину " + nameOf(graph, best.to) + " в дерево.",
      current: best.to,
      activeEdge: best.edge.id,
    });
    candidates = primCandidates(graph, recorder.visited);
  }

  recorder.frontier = [];
  recorder.structure = [];
  let ending =
    "Остовное дерево готово: " +
    recorder.treeEdges.length +
    " " +
    edgesWord(recorder.treeEdges.length) +
    ", общий вес " +
    total +
    ".";
  if (recorder.visited.length < graph.vertices.length) {
    ending =
      "Из дерева больше нет рёбер наружу, а вершины ещё остались: граф несвязный. Получился остов только одной компоненты, вес " +
      total +
      ".";
  }
  snap(recorder, { line: 4, note: ending });
  return finished(recorder);
}

function findRoot(parent: Record<string, string>, id: string): string {
  let root = id;
  while (parent[root] !== root) {
    root = parent[root];
  }
  return root;
}

export function runKruskal(graph: Graph): Trace {
  if (graph.vertices.length === 0) {
    return failed("Поставьте хотя бы одну вершину.");
  }
  const recorder = createRecorder(graph, "Компоненты");
  const parent: Record<string, string> = {};
  for (const vertex of graph.vertices) {
    parent[vertex.id] = vertex.id;
  }

  const candidates: Candidate[] = [];
  for (const edge of graph.edges) {
    if (edge.source === edge.target) {
      continue;
    }
    candidates.push({
      edge: edge,
      from: edge.source,
      to: edge.target,
      weight: weightOf(graph, edge),
      title: edgeTitle(graph, edge.source, edge.target, false),
    });
  }
  candidates.sort(compareCandidates);

  function syncGroups() {
    const groups: Record<string, string[]> = {};
    const order: string[] = [];
    for (const id of sortedVertexIds(graph)) {
      const root = findRoot(parent, id);
      if (groups[root] === undefined) {
        groups[root] = [];
        order.push(root);
      }
      groups[root].push(id);
    }
    recorder.structure = [];
    recorder.labels = {};
    for (let i = 0; i < order.length; i++) {
      const members = groups[order[i]];
      recorder.structure.push("{" + namesOf(graph, members).join(", ") + "}");
      if (members.length > 1) {
        for (const id of members) {
          recorder.labels[id] = String(i + 1);
        }
      }
    }
  }

  recorder.tableHead = ["Ребро", "Вес", "Решение"];
  for (const candidate of candidates) {
    recorder.table.push({
      id: candidate.edge.id,
      cells: [candidate.title, String(candidate.weight), ""],
      changed: false,
      done: false,
    });
  }
  syncGroups();
  recorder.result = "Вес остова: 0";
  let intro = "Сортируем рёбра по весу. Сначала каждая вершина — отдельная компонента.";
  if (graph.isDirected) {
    intro = intro + " Направление рёбер не учитываем.";
  }
  snap(recorder, { line: 0, note: intro });

  let total = 0;
  const needed = graph.vertices.length - 1;
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const row = recorder.table[i];
    snap(recorder, {
      line: 1,
      note: "Следующее по весу ребро — " + candidate.title + " (" + candidate.weight + ").",
      activeEdge: candidate.edge.id,
    });
    const first = findRoot(parent, candidate.from);
    const second = findRoot(parent, candidate.to);
    const takes = first !== second;
    const choice: Choice = {
      kind: "options",
      fixed: [],
      question: "Возьмём ребро " + candidate.title + "?",
      options: [
        { id: "take", label: "Взять" },
        { id: "skip", label: "Пропустить" },
      ],
      answers: [takes ? "take" : "skip"],
      multiple: false,
      why: takes
        ? "Концы в разных компонентах — ребро не замкнёт цикл, его можно брать."
        : "Концы уже в одной компоненте — ребро замкнёт цикл, его пропускаем.",
    };
    if (takes) {
      parent[first] = second;
      recorder.treeEdges.push(candidate.edge.id);
      if (!recorder.visited.includes(candidate.from)) {
        recorder.visited.push(candidate.from);
      }
      if (!recorder.visited.includes(candidate.to)) {
        recorder.visited.push(candidate.to);
      }
      total = total + candidate.weight;
      row.cells[2] = "взяли";
      row.changed = true;
      row.done = true;
      syncGroups();
      recorder.result = "Вес остова: " + total;
      snap(recorder, {
        line: 3,
        note:
          nameOf(graph, candidate.from) +
          " и " +
          nameOf(graph, candidate.to) +
          " были в разных компонентах — берём ребро и объединяем их.",
        activeEdge: candidate.edge.id,
        choice: choice,
      });
      if (recorder.treeEdges.length === needed) {
        snap(recorder, {
          line: 5,
          note:
            "Взяли " +
            needed +
            " " +
            edgesWord(needed) +
            " — для " +
            graph.vertices.length +
            " вершин дерево готово, остальные рёбра можно не смотреть. Вес " +
            total +
            ".",
        });
        return finished(recorder);
      }
    } else {
      row.cells[2] = "цикл";
      row.changed = true;
      snap(recorder, {
        line: 4,
        note:
          nameOf(graph, candidate.from) +
          " и " +
          nameOf(graph, candidate.to) +
          " уже связаны — ребро замкнуло бы цикл, пропускаем.",
        activeEdge: candidate.edge.id,
        choice: choice,
      });
    }
  }
  snap(recorder, {
    line: 5,
    note:
      "Рёбра кончились. Граф несвязный, поэтому вместо дерева получился остовный лес из " +
      recorder.structure.length +
      " частей, вес " +
      total +
      ".",
  });
  return finished(recorder);
}

export function runTopologicalSort(graph: Graph): Trace {
  if (!graph.isDirected) {
    return failed(
      "Топологическая сортировка нужна для ориентированного графа: переключите граф на ориентированный.",
    );
  }
  if (graph.vertices.length === 0) {
    return failed("Поставьте хотя бы одну вершину.");
  }
  const recorder = createRecorder(graph, "Очередь");
  const incoming: Record<string, number> = {};
  for (const vertex of graph.vertices) {
    incoming[vertex.id] = 0;
  }
  for (const edge of graph.edges) {
    incoming[edge.target] = incoming[edge.target] + 1;
  }
  for (const vertex of graph.vertices) {
    recorder.labels[vertex.id] = String(incoming[vertex.id]);
  }
  snap(recorder, {
    line: 0,
    note: "Считаем, сколько рёбер входит в каждую вершину. Числа у вершин — это входящая степень.",
  });

  const queue: string[] = [];
  for (const id of sortedVertexIds(graph)) {
    if (incoming[id] === 0) {
      queue.push(id);
    }
  }
  recorder.frontier = queue.slice();
  recorder.structure = namesOf(graph, queue);
  let start =
    "В очередь — вершины, в которые ничего не входит: " + namesOf(graph, queue).join(", ") + ".";
  if (queue.length === 0) {
    start = "Нет ни одной вершины, в которую ничего не входит.";
  }
  snap(recorder, { line: 1, note: start });

  const order: string[] = [];
  while (queue.length > 0) {
    const head = queue[0];
    const targets: string[] = [];
    const ready: string[] = [];
    const waiting: string[] = [];
    for (const arc of arcsFrom(graph, head, false)) {
      if (!targets.includes(arc.to)) {
        targets.push(arc.to);
        if (incoming[arc.to] - 1 === 0) {
          ready.push(arc.to);
        } else {
          waiting.push(arc.to);
        }
      }
    }
    let choice: Choice | null = null;
    if (targets.length > 0) {
      let why = "Ни у одной из них входящие рёбра не кончатся — очередь не пополнится.";
      if (ready.length > 0) {
        why =
          "После удаления рёбер из " +
          nameOf(graph, head) +
          " ни одного входящего не останется у " +
          namesOf(graph, ready).join(", ") +
          " — они и встанут в очередь.";
      }
      if (waiting.length > 0) {
        why = why + " В " + namesOf(graph, waiting).join(", ") + " ещё входят другие рёбра.";
      }
      choice = manyChoice(
        "Какие вершины встанут в очередь, когда уберём рёбра из " + nameOf(graph, head) + "?",
        vertexOptions(graph, targets),
        ready,
        why,
        recorder.steps.length,
        { kind: "vertices" },
      );
    }
    queue.shift();
    order.push(head);
    recorder.visited.push(head);
    recorder.frontier = queue.slice();
    recorder.structure = namesOf(graph, queue);
    recorder.result = namesOf(graph, order).join(" → ");
    snap(recorder, {
      line: 3,
      note: "Берём " + nameOf(graph, head) + " и дописываем в ответ.",
      current: head,
      choice: choice,
    });
    for (const arc of arcsFrom(graph, head, false)) {
      incoming[arc.to] = incoming[arc.to] - 1;
      recorder.labels[arc.to] = String(incoming[arc.to]);
      recorder.treeEdges.push(arc.edge.id);
      let note =
        "Убираем ребро " +
        nameOf(graph, head) +
        " → " +
        nameOf(graph, arc.to) +
        ": в " +
        nameOf(graph, arc.to) +
        " теперь входит " +
        incoming[arc.to] +
        ".";
      if (incoming[arc.to] === 0) {
        queue.push(arc.to);
        recorder.frontier = queue.slice();
        recorder.structure = namesOf(graph, queue);
        note = note + " Больше ничего не входит — ставим в очередь.";
      }
      snap(recorder, { line: 4, note: note, current: head, activeEdge: arc.edge.id });
    }
  }

  let ending =
    "Готово. Порядок: " + namesOf(graph, order).join(" → ") + ". Все рёбра идут слева направо.";
  if (order.length < graph.vertices.length) {
    const left: string[] = [];
    for (const id of sortedVertexIds(graph)) {
      if (!order.includes(id)) {
        left.push(nameOf(graph, id));
      }
    }
    ending =
      "Очередь пуста, а в " +
      left.join(", ") +
      " всё ещё что-то входит. Значит, в графе есть цикл — топологического порядка нет.";
  }
  snap(recorder, { line: 5, note: ending });
  return finished(recorder);
}
