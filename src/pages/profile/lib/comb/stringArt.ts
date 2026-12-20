export interface Chord {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function circleVertices(
  n: number,
  cx: number,
  cy: number,
  radius: number,
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 + Math.PI;
    pts.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  }
  return pts;
}

export function buildModularChords(
  n: number,
  k: number,
  cx: number,
  cy: number,
  radius: number,
): Chord[] {
  const chords: Chord[] = [];
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * Math.PI * 2 + Math.PI;
    const target = (k * i) % n;
    const a2 = (target / n) * Math.PI * 2 + Math.PI;

    if (Math.abs(Math.sin((a2 - a1) / 2)) < 1e-4) {
      continue;
    }

    chords.push({
      x1: cx + Math.cos(a1) * radius,
      y1: cy + Math.sin(a1) * radius,
      x2: cx + Math.cos(a2) * radius,
      y2: cy + Math.sin(a2) * radius,
    });
  }
  return chords;
}

export function integerResonance(k: number): {
  nearestInt: number;
  strength: number;
} {
  const nearestInt = Math.round(k);
  const dist = Math.abs(k - nearestInt);
  const window = 0.14;
  if (dist >= window) {
    return { nearestInt, strength: 0 };
  }
  const t = 1 - dist / window;
  return { nearestInt, strength: t * t * (3 - 2 * t) };
}
