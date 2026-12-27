import { clamp } from "./pointer";

interface Point {
  x: number;
  y: number;
}

export const MAX_BEND = 600;
export const MIN_BEND = 8;
const NEW_ARC_SHARE = 0.25;
const HALF_ANGLE = Math.PI / 3;
const HALF_SIN = Math.sin(HALF_ANGLE);
const HALF_COS = Math.cos(HALF_ANGLE);
const GRAB_LIMIT = 0.85;
const SEARCH_STEPS = 24;

interface Chord {
  middle: Point;
  along: Point;
  normal: Point;
  half: number;
}

function chordOf(source: Point, target: Point): Chord {
  const length = Math.hypot(target.x - source.x, target.y - source.y) || 1;
  const along = { x: (target.x - source.x) / length, y: (target.y - source.y) / length };
  return {
    middle: { x: (source.x + target.x) / 2, y: (source.y + target.y) / 2 },
    along,
    normal: { x: -along.y, y: along.x },
    half: length / 2,
  };
}

function heightAt(angle: number): number {
  return (Math.cos(angle) - HALF_COS) / (1 - HALF_COS);
}

function pointAt({ middle, along, normal, half }: Chord, bend: number, angle: number): Point {
  const forward = (half * Math.sin(angle)) / HALF_SIN;
  const aside = bend * heightAt(angle);
  return {
    x: middle.x + along.x * forward + normal.x * aside,
    y: middle.y + along.y * forward + normal.y * aside,
  };
}

function borderAngle(chord: Chord, bend: number, center: Point, end: number, radius: number) {
  let inside = end;
  let outside = 0;
  for (let step = 0; step < SEARCH_STEPS; step++) {
    const angle = (inside + outside) / 2;
    const point = pointAt(chord, bend, angle);
    if (Math.hypot(point.x - center.x, point.y - center.y) < radius) {
      inside = angle;
    } else {
      outside = angle;
    }
  }
  return outside;
}

function format(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function arcPath(source: Point, target: Point, radius: number, bend: number): string {
  const chord = chordOf(source, target);
  if (chord.half <= radius) {
    return "";
  }
  const start = pointAt(chord, bend, borderAngle(chord, bend, source, -HALF_ANGLE, radius));
  const end = pointAt(chord, bend, borderAngle(chord, bend, target, HALF_ANGLE, radius));
  const radiusAlong = chord.half / HALF_SIN;
  const radiusAside = Math.abs(bend) / (1 - HALF_COS);
  const tilt = (Math.atan2(chord.along.y, chord.along.x) * 180) / Math.PI;
  const sweep = bend > 0 ? 0 : 1;
  return [
    "M",
    format(start.x),
    format(start.y),
    "A",
    format(radiusAlong),
    format(radiusAside),
    format(tilt),
    0,
    sweep,
    format(end.x),
    format(end.y),
  ].join(" ");
}

export function arcTop(source: Point, target: Point, bend: number): Point {
  return pointAt(chordOf(source, target), bend, 0);
}

export function arcPoints(source: Point, target: Point, bend: number): Point[] {
  const chord = chordOf(source, target);
  return [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((share) =>
    pointAt(chord, bend, share * HALF_ANGLE),
  );
}

export function bendThrough(source: Point, target: Point, point: Point): number {
  const { middle, along, normal, half } = chordOf(source, target);
  const dx = point.x - middle.x;
  const dy = point.y - middle.y;
  const forward = clamp((dx * along.x + dy * along.y) / half, -GRAB_LIMIT, GRAB_LIMIT);
  const aside = dx * normal.x + dy * normal.y;
  return aside / heightAt(Math.asin(forward * HALF_SIN));
}

export function settleBend(bend: number): number | null {
  if (Math.abs(bend) < MIN_BEND) {
    return null;
  }
  return Math.round(clamp(bend, -MAX_BEND, MAX_BEND));
}

export function newArcBend(source: Point, target: Point): number {
  const length = Math.hypot(target.x - source.x, target.y - source.y);
  return Math.round(clamp(length * NEW_ARC_SHARE, MIN_BEND * 3, MAX_BEND));
}
