import type { Edge, Graph, Vertex } from "@/entities/graph";

export function buildGraph(directed: boolean, points: number[][], links: number[][]): Graph {
  const vertices: Vertex[] = [];
  for (let i = 0; i < points.length; i++) {
    vertices.push({
      id: "v" + (i + 1),
      label: String(i + 1),
      x: points[i][0],
      y: points[i][1],
      color: "GRAY",
      weight: 0,
    });
  }
  const edges: Edge[] = [];
  for (let i = 0; i < links.length; i++) {
    const link = links[i];
    edges.push({
      id: "e" + (i + 1),
      source: "v" + link[0],
      target: "v" + link[1],
      label: "",
      color: "GRAY",
      weight: link.length > 2 ? link[2] : 0,
    });
  }
  return { name: "", isDirected: directed, vertices: vertices, edges: edges };
}

export function traversalExample(): Graph {
  return buildGraph(
    false,
    [
      [300, 60],
      [160, 170],
      [440, 170],
      [80, 300],
      [240, 300],
      [380, 300],
      [520, 300],
      [300, 420],
    ],
    [
      [1, 2],
      [1, 3],
      [2, 4],
      [2, 5],
      [3, 6],
      [3, 7],
      [5, 8],
      [6, 8],
      [4, 5],
    ],
  );
}

export function weightedExample(): Graph {
  return buildGraph(
    false,
    [
      [80, 220],
      [240, 80],
      [240, 360],
      [420, 80],
      [420, 360],
      [580, 220],
    ],
    [
      [1, 2, 4],
      [1, 3, 2],
      [2, 3, 1],
      [2, 4, 5],
      [3, 5, 8],
      [3, 4, 9],
      [4, 5, 2],
      [4, 6, 6],
      [5, 6, 3],
    ],
  );
}

export function negativeExample(): Graph {
  return buildGraph(
    true,
    [
      [80, 220],
      [260, 80],
      [260, 360],
      [460, 80],
      [460, 360],
    ],
    [
      [1, 2, 6],
      [1, 3, 7],
      [2, 4, 5],
      [2, 5, -4],
      [3, 4, -3],
      [3, 5, 9],
      [4, 2, -2],
      [5, 4, 7],
    ],
  );
}

export function dagExample(): Graph {
  return buildGraph(
    true,
    [
      [80, 100],
      [80, 320],
      [260, 100],
      [260, 320],
      [440, 210],
      [600, 210],
    ],
    [
      [1, 3],
      [2, 3],
      [2, 4],
      [3, 5],
      [4, 5],
      [5, 6],
      [1, 6],
    ],
  );
}

export function componentsExample(): Graph {
  return buildGraph(
    false,
    [
      [80, 100],
      [200, 60],
      [200, 180],
      [380, 100],
      [500, 60],
      [500, 180],
      [160, 340],
      [320, 340],
      [480, 340],
    ],
    [
      [1, 2],
      [1, 3],
      [2, 3],
      [4, 5],
      [5, 6],
      [7, 8],
    ],
  );
}

export function bipartiteExample(): Graph {
  return buildGraph(
    false,
    [
      [120, 80],
      [320, 80],
      [520, 80],
      [120, 340],
      [320, 340],
      [520, 340],
    ],
    [
      [1, 4],
      [1, 5],
      [2, 4],
      [2, 6],
      [3, 5],
      [3, 6],
      [2, 5],
    ],
  );
}

export function cycleExample(): Graph {
  return buildGraph(
    true,
    [
      [80, 200],
      [240, 80],
      [240, 320],
      [420, 80],
      [420, 320],
      [580, 200],
    ],
    [
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
      [3, 5],
      [5, 6],
      [6, 3],
    ],
  );
}

export function strongExample(): Graph {
  return buildGraph(
    true,
    [
      [80, 80],
      [80, 320],
      [240, 200],
      [400, 80],
      [400, 320],
      [560, 200],
      [700, 200],
    ],
    [
      [1, 2],
      [2, 3],
      [3, 1],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 4],
      [6, 7],
    ],
  );
}

export function bridgesExample(): Graph {
  return buildGraph(
    false,
    [
      [80, 80],
      [80, 320],
      [230, 200],
      [380, 200],
      [530, 80],
      [530, 320],
      [680, 80],
    ],
    [
      [1, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [4, 5],
      [4, 6],
      [5, 6],
      [5, 7],
    ],
  );
}

export function floydExample(): Graph {
  return buildGraph(
    true,
    [
      [80, 80],
      [420, 80],
      [420, 340],
      [80, 340],
    ],
    [
      [1, 2, 3],
      [1, 4, 7],
      [2, 1, 8],
      [2, 3, 2],
      [3, 1, 5],
      [3, 4, 1],
      [4, 1, 2],
    ],
  );
}

export function centerExample(): Graph {
  return buildGraph(
    false,
    [
      [60, 200],
      [200, 200],
      [340, 80],
      [340, 320],
      [480, 200],
      [620, 200],
      [620, 60],
    ],
    [
      [1, 2],
      [2, 3],
      [2, 4],
      [3, 5],
      [4, 5],
      [5, 6],
      [5, 7],
    ],
  );
}

export function eulerExample(): Graph {
  return buildGraph(
    false,
    [
      [120, 340],
      [440, 340],
      [120, 160],
      [440, 160],
      [280, 40],
    ],
    [
      [1, 2],
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
      [3, 4],
      [3, 5],
      [4, 5],
    ],
  );
}

export function hamiltonExample(): Graph {
  return buildGraph(
    false,
    [
      [80, 200],
      [240, 60],
      [240, 340],
      [420, 60],
      [420, 340],
      [580, 200],
    ],
    [
      [1, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [2, 5],
      [3, 5],
      [4, 6],
      [5, 6],
    ],
  );
}

export function coloringExample(): Graph {
  return buildGraph(
    false,
    [
      [300, 60],
      [120, 170],
      [480, 170],
      [190, 360],
      [410, 360],
      [300, 220],
    ],
    [
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 5],
      [4, 5],
      [6, 1],
      [6, 2],
      [6, 3],
      [6, 4],
      [6, 5],
    ],
  );
}

export function flowExample(): Graph {
  return buildGraph(
    true,
    [
      [60, 200],
      [230, 80],
      [230, 320],
      [430, 80],
      [430, 320],
      [600, 200],
    ],
    [
      [1, 2, 10],
      [1, 3, 8],
      [2, 3, 2],
      [2, 4, 5],
      [2, 5, 7],
      [3, 5, 10],
      [4, 6, 10],
      [5, 4, 3],
      [5, 6, 4],
    ],
  );
}
