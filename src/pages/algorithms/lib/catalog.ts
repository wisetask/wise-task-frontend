import {
  runBellmanFord,
  runBfs,
  runBipartite,
  runComponents,
  runDfs,
  runDijkstra,
  runKruskal,
  runPrim,
  runTopologicalSort,
  type Graph,
  type Trace,
} from "@/entities/graph";
import {
  bipartiteExample,
  componentsExample,
  dagExample,
  negativeExample,
  traversalExample,
  weightedExample,
} from "./examples";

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
    about:
      "Дан граф G = (V, E) и стартовая вершина s. Вершины обрабатываются в порядке очереди: из начала очереди извлекается вершина u, и каждая ещё не посещённая вершина v, для которой (u, v) ∈ E, помечается посещённой, получает d(v) = d(u) + 1 и добавляется в конец очереди. По окончании d(v) равно длине кратчайшего по числу рёбер пути из s в v.",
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
    about:
      "Дан граф G = (V, E) и стартовая вершина s. Процедура dfs(u) помечает вершину u посещённой и для каждой непосещённой вершины v, для которой (u, v) ∈ E, вызывает dfs(v). Когда у u не осталось непосещённых соседей, происходит возврат в вершину, из которой пришли в u. Обход посещает все вершины, достижимые из s.",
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
    about:
      "Компонента связности неориентированного графа — максимальное по включению множество вершин, любые две из которых соединены путём. Алгоритм перебирает вершины; для каждой ещё не помеченной вершины запускается обход, и все достигнутые им вершины образуют новую компоненту.",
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
    about:
      "Граф G = (V, E) двудольный, если V = V₁ ∪ V₂, V₁ ∩ V₂ = ∅ и каждое ребро соединяет вершины из разных долей. Обход красит вершины в два цвета: сосед получает цвет, противоположный цвету текущей вершины. Если найдено ребро, концы которого одного цвета, граф не двудольный: он содержит цикл нечётной длины (теорема Кёнига).",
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
    about:
      "Топологическая сортировка ориентированного ациклического графа — нумерация вершин, при которой для каждого ребра (u, v) номер u меньше номера v. Алгоритм Кана: в очередь помещаются вершины с нулевой входящей степенью; извлечённая вершина добавляется в ответ, входящие степени её соседей уменьшаются на 1, и вершины, чья степень стала 0, добавляются в очередь. Если в ответ попали не все вершины, граф содержит цикл.",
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
    about:
      "Дан взвешенный граф с весами w(u, v) ≥ 0 и вершина s. Изначально d(s) = 0, d(v) = ∞ для v ≠ s. На каждом шаге выбирается необработанная вершина u с минимальным d(u), она помечается обработанной, и для каждого ребра (u, v) выполняется релаксация: d(v) = min(d(v), d(u) + w(u, v)). После обработки всех вершин d(v) — длина кратчайшего пути из s в v.",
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
    about:
      "Дан взвешенный граф G = (V, E) и вершина s; веса могут быть отрицательными. Изначально d(s) = 0, d(v) = ∞ для v ≠ s. |V| − 1 раз выполняется релаксация всех рёбер: d(v) = min(d(v), d(u) + w(u, v)). Если на следующей итерации какое-то расстояние ещё уменьшается, из s достижим цикл отрицательного веса.",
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
    about:
      "Минимальное остовное дерево связного взвешенного неориентированного графа — остовное дерево с наименьшей суммой весов рёбер. Алгоритм Прима начинает с дерева из одной вершины и на каждом шаге добавляет ребро минимального веса среди рёбер, у которых ровно один конец лежит в дереве. Корректность следует из леммы о безопасном ребре.",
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
    about:
      "Рёбра упорядочиваются по неубыванию веса, изначально каждая вершина образует отдельную компоненту. Ребро (u, v) добавляется в остов, если u и v лежат в разных компонентах, после чего компоненты объединяются (система непересекающихся множеств). Результат — минимальное остовное дерево, а для несвязного графа — минимальный остовный лес.",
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
