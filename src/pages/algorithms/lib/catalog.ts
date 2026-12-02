import type { Graph } from "@/entities/graph";
import {
  bipartiteExample,
  componentsExample,
  dagExample,
  negativeExample,
  traversalExample,
  weightedExample,
} from "./examples";
import { runBellmanFord, runDijkstra } from "./paths";
import type { Trace } from "./trace";
import { runBfs, runBipartite, runComponents, runDfs } from "./traversals";
import { runKruskal, runPrim, runTopologicalSort } from "./trees";

export type AlgorithmId =
  | "bfs"
  | "dfs"
  | "components"
  | "bipartite"
  | "topological"
  | "dijkstra"
  | "bellman-ford"
  | "prim"
  | "kruskal";

export interface Legend {
  current: string;
  frontier: string;
  visited: string;
  tree: string;
  labels: string;
}

export interface AlgorithmInfo {
  id: AlgorithmId;
  title: string;
  group: string;
  short: string;
  about: string;
  cost: string;
  resultTitle: string;
  needsStart: boolean;
  lines: string[];
  legend: Legend;
  example: () => Graph;
  run: (graph: Graph, startId: string) => Trace;
}

export const ALGORITHMS: AlgorithmInfo[] = [
  {
    id: "bfs",
    title: "Обход в ширину",
    group: "Обходы",
    short: "Волной, по уровням",
    about:
      "Обходит граф слоями: сначала соседей старта, потом их соседей и так далее. Находит путь с наименьшим числом рёбер.",
    cost: "O(V + E)",
    resultTitle: "Порядок обхода",
    needsStart: true,
    lines: [
      "положить s в очередь, d[s] = 0",
      "пока очередь не пуста:",
      "  v ← взять из начала очереди",
      "  для каждого соседа u вершины v:",
      "    если u не отмечена: отметить, d[u] = d[v] + 1, в конец очереди",
      "конец: d — расстояния в рёбрах",
    ],
    legend: {
      current: "сейчас обрабатываем",
      frontier: "ждёт в очереди",
      visited: "уже отмечена",
      tree: "дерево обхода",
      labels: "число рёбер от старта",
    },
    example: traversalExample,
    run: runBfs,
  },
  {
    id: "dfs",
    title: "Обход в глубину",
    group: "Обходы",
    short: "Вглубь до упора и назад",
    about:
      "Идёт как можно дальше по первой непосещённой соседке, а в тупике возвращается назад. Основа для поиска циклов, мостов и топологической сортировки.",
    cost: "O(V + E)",
    resultTitle: "Порядок входа",
    needsStart: true,
    lines: [
      "войти(s)",
      "войти(v): отметить v",
      "  для каждого соседа u вершины v:",
      "    если u не посещена → войти(u)",
      "  вернуться туда, откуда пришли",
      "конец",
    ],
    legend: {
      current: "здесь сейчас",
      frontier: "на пути назад (в стеке)",
      visited: "посещена",
      tree: "дерево обхода",
      labels: "порядок входа",
    },
    example: traversalExample,
    run: runDfs,
  },
  {
    id: "components",
    title: "Компоненты связности",
    group: "Связность",
    short: "На сколько кусков распадается граф",
    about:
      "Берёт по очереди неотмеченные вершины и обходом отмечает всё, что из них достижимо. Каждый такой обход — новая компонента.",
    cost: "O(V + E)",
    resultTitle: "Компоненты",
    needsStart: false,
    lines: [
      "k ← 0",
      "для каждой вершины s по порядку: если не отмечена → k ← k + 1",
      "  обойти всё достижимое из s и отметить номером k",
      "ответ: k компонент",
    ],
    legend: {
      current: "начало компоненты",
      frontier: "ждёт в очереди",
      visited: "уже в компоненте",
      tree: "рёбра обхода",
      labels: "номер компоненты",
    },
    example: componentsExample,
    run: (graph) => runComponents(graph),
  },
  {
    id: "bipartite",
    title: "Проверка на двудольность",
    group: "Связность",
    short: "Раскраска в два цвета",
    about:
      "Красит вершины в две доли так, чтобы концы любого ребра были в разных. Если не получается — в графе есть цикл нечётной длины.",
    cost: "O(V + E)",
    resultTitle: "Доли",
    needsStart: false,
    lines: [
      "для непокрашенной s: s → доля 1, в очередь",
      "пока очередь не пуста: v ← из очереди",
      "  для каждого соседа u:",
      "    если u не покрашена: u → другая доля, в очередь",
      "    если u в той же доле, что v: не двудольный",
      "конфликтов нет — двудольный",
    ],
    legend: {
      current: "сейчас обрабатываем",
      frontier: "ждёт в очереди",
      visited: "покрашена",
      tree: "рёбра обхода",
      labels: "номер доли",
    },
    example: bipartiteExample,
    run: (graph) => runBipartite(graph),
  },
  {
    id: "topological",
    title: "Топологическая сортировка",
    group: "Связность",
    short: "Порядок без стрелок назад",
    about:
      "Выстраивает вершины ориентированного графа так, чтобы все рёбра шли слева направо. Нужна, когда задачи зависят друг от друга. Алгоритм Кана.",
    cost: "O(V + E)",
    resultTitle: "Ответ",
    needsStart: false,
    lines: [
      "in[v] = число входящих рёбер",
      "в очередь все v с in[v] = 0",
      "пока очередь не пуста:",
      "  v ← из очереди, дописать в ответ",
      "  для каждого v → u: in[u] − 1, если стало 0 — в очередь",
      "если в ответе не все вершины — есть цикл",
    ],
    legend: {
      current: "дописываем в ответ",
      frontier: "ждёт в очереди",
      visited: "уже в ответе",
      tree: "убранные рёбра",
      labels: "сколько рёбер ещё входит",
    },
    example: dagExample,
    run: (graph) => runTopologicalSort(graph),
  },
  {
    id: "dijkstra",
    title: "Дейкстра",
    group: "Кратчайшие пути",
    short: "Кратчайшие пути по весам",
    about:
      "Каждый раз берёт необработанную вершину с наименьшим расстоянием и пытается улучшить пути через неё. Работает, только если веса неотрицательные.",
    cost: "O(V²) или O(E log V) с кучей",
    resultTitle: "Расстояния",
    needsStart: true,
    lines: [
      "d[s] = 0, остальные ∞",
      "пока есть необработанные с d < ∞:",
      "  v ← необработанная с наименьшим d",
      "  для каждого ребра v → u с весом w:",
      "    если d[v] + w < d[u]: d[u] = d[v] + w",
      "  отметить v обработанной",
      "конец: d — кратчайшие расстояния",
    ],
    legend: {
      current: "обрабатываем",
      frontier: "кандидаты (d уже известно)",
      visited: "обработана, d окончательное",
      tree: "дерево кратчайших путей",
      labels: "текущее расстояние d",
    },
    example: weightedExample,
    run: runDijkstra,
  },
  {
    id: "bellman-ford",
    title: "Беллман — Форд",
    group: "Кратчайшие пути",
    short: "Пути с отрицательными весами",
    about:
      "Много раз проходит по всем рёбрам и улучшает расстояния. Медленнее Дейкстры, зато работает с отрицательными весами и находит отрицательные циклы.",
    cost: "O(V · E)",
    resultTitle: "Расстояния",
    needsStart: true,
    lines: [
      "d[s] = 0, остальные ∞",
      "повторить n − 1 раз:",
      "  для каждого ребра u → v с весом w:",
      "    если d[u] + w < d[v]: d[v] = d[u] + w",
      "  если за раунд ничего не изменилось — стоп",
      "если ребро ещё улучшает путь — отрицательный цикл",
      "конец: d — кратчайшие расстояния",
    ],
    legend: {
      current: "только что улучшили",
      frontier: "",
      visited: "d уже известно",
      tree: "дерево кратчайших путей",
      labels: "текущее расстояние d",
    },
    example: negativeExample,
    run: runBellmanFord,
  },
  {
    id: "prim",
    title: "Прим",
    group: "Остовные деревья",
    short: "Дерево растёт из одной вершины",
    about:
      "Строит минимальное остовное дерево: начинает с одной вершины и каждый раз присоединяет самое лёгкое ребро, ведущее наружу.",
    cost: "O(E log V)",
    resultTitle: "Итог",
    needsStart: true,
    lines: [
      "дерево ← {s}",
      "пока есть рёбра из дерева наружу:",
      "  выбрать самое лёгкое такое ребро",
      "  добавить ребро и его новую вершину",
      "конец: остовное дерево",
    ],
    legend: {
      current: "только что присоединили",
      frontier: "можно присоединить",
      visited: "в дереве",
      tree: "рёбра дерева",
      labels: "",
    },
    example: weightedExample,
    run: runPrim,
  },
  {
    id: "kruskal",
    title: "Краскал",
    group: "Остовные деревья",
    short: "Самые лёгкие рёбра без циклов",
    about:
      "Перебирает рёбра от лёгких к тяжёлым и берёт ребро, если оно соединяет разные компоненты. Компоненты хранятся в системе непересекающихся множеств.",
    cost: "O(E log E)",
    resultTitle: "Итог",
    needsStart: false,
    lines: [
      "отсортировать рёбра по весу, каждая вершина — своя компонента",
      "для каждого ребра u — v по порядку:",
      "  если u и v в разных компонентах:",
      "    взять ребро, объединить компоненты",
      "  иначе пропустить — будет цикл",
      "конец: n − 1 рёбер или лес",
    ],
    legend: {
      current: "",
      frontier: "",
      visited: "уже в каком-то дереве",
      tree: "взятые рёбра",
      labels: "номер компоненты",
    },
    example: weightedExample,
    run: (graph) => runKruskal(graph),
  },
];

export const GROUPS: string[] = ["Обходы", "Связность", "Кратчайшие пути", "Остовные деревья"];

export function findAlgorithm(id: string): AlgorithmInfo {
  for (const info of ALGORITHMS) {
    if (info.id === id) {
      return info;
    }
  }
  return ALGORITHMS[0];
}

export function algorithmsInGroup(group: string): AlgorithmInfo[] {
  const list: AlgorithmInfo[] = [];
  for (const info of ALGORITHMS) {
    if (info.group === group) {
      list.push(info);
    }
  }
  return list;
}

export function firstVertexId(graph: Graph): string {
  let best = "";
  let bestLabel = "";
  for (const vertex of graph.vertices) {
    if (best === "" || vertex.label.localeCompare(bestLabel, "ru", { numeric: true }) < 0) {
      best = vertex.id;
      bestLabel = vertex.label;
    }
  }
  return best;
}
