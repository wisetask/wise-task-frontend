import type { EdgeArc } from "@/entities/graph";
import { clamp } from "./pointer";

interface Point {
  x: number;
  y: number;
}

export const MAX_BEND = 600;
export const MIN_BEND = 8;
export const MIN_LEAN = 6;
const NEW_ARC_SHARE = 0.25;
const HALF_ANGLE = Math.PI / 3;
const HALF_SIN = Math.sin(HALF_ANGLE);
const HALF_COS = Math.cos(HALF_ANGLE);
const GRAB_ANGLE = HALF_ANGLE * 0.8;
const GRAB_SAMPLES = 60;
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

function limitLean({ half }: Chord, { bend, lean }: EdgeArc): number {
  const limit = Math.min(half * 2, half * 0.45 + Math.abs(bend));
  return clamp(lean, -limit, limit);
}

function heightAt(angle: number): number {
  return (Math.cos(angle) - HALF_COS) / (1 - HALF_COS);
}

function pointAt(chord: Chord, arc: EdgeArc, angle: number): Point {
  const { middle, along, normal, half } = chord;
  const height = heightAt(angle);
  const forward = (half * Math.sin(angle)) / HALF_SIN + limitLean(chord, arc) * height;
  const aside = arc.bend * height;
  return {
    x: middle.x + along.x * forward + normal.x * aside,
    y: middle.y + along.y * forward + normal.y * aside,
  };
}

function borderAngle(chord: Chord, arc: EdgeArc, center: Point, end: number, radius: number) {
  let inside = end;
  let outside = 0;
  for (let step = 0; step < SEARCH_STEPS; step++) {
    const angle = (inside + outside) / 2;
    const point = pointAt(chord, arc, angle);
    if (Math.hypot(point.x - center.x, point.y - center.y) < radius) {
      inside = angle;
    } else {
      outside = angle;
    }
  }
  return outside;
}

export function ellipseOf(source: Point, target: Point, arc: EdgeArc) {
  const chord = chordOf(source, target);
  const { along, normal, half } = chord;
  const lean = limitLean(chord, arc) / (1 - HALF_COS);
  const bend = arc.bend / (1 - HALF_COS);
  const first = { x: (along.x * half) / HALF_SIN, y: (along.y * half) / HALF_SIN };
  const second = { x: along.x * lean + normal.x * bend, y: along.y * lean + normal.y * bend };
  const xx = first.x ** 2 + second.x ** 2;
  const yy = first.y ** 2 + second.y ** 2;
  const xy = first.x * first.y + second.x * second.y;
  const spread = Math.hypot(xx - yy, 2 * xy);
  return {
    long: Math.sqrt((xx + yy + spread) / 2),
    short: Math.sqrt(Math.max(0, (xx + yy - spread) / 2)),
    tilt: (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI,
  };
}

function format(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function arcPath(source: Point, target: Point, radius: number, arc: EdgeArc): string {
  const chord = chordOf(source, target);
  if (chord.half <= radius) {
    return "";
  }
  const start = pointAt(chord, arc, borderAngle(chord, arc, source, -HALF_ANGLE, radius));
  const end = pointAt(chord, arc, borderAngle(chord, arc, target, HALF_ANGLE, radius));
  const { long, short, tilt } = ellipseOf(source, target, arc);
  return [
    "M",
    format(start.x),
    format(start.y),
    "A",
    format(long),
    format(short),
    format(tilt),
    0,
    arc.bend > 0 ? 0 : 1,
    format(end.x),
    format(end.y),
  ].join(" ");
}

export function arcTop(source: Point, target: Point, arc: EdgeArc): Point {
  return pointAt(chordOf(source, target), arc, 0);
}

export function arcPoints(source: Point, target: Point, arc: EdgeArc): Point[] {
  const chord = chordOf(source, target);
  return [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((share) =>
    pointAt(chord, arc, share * HALF_ANGLE),
  );
}

export interface ArcGrab {
  angle: number;
  offset: Point;
}

export function grabArc(source: Point, target: Point, arc: EdgeArc, pointer: Point): ArcGrab {
  const chord = chordOf(source, target);
  let grab: ArcGrab = { angle: 0, offset: { x: 0, y: 0 } };
  let nearest = Infinity;
  for (let i = 0; i <= GRAB_SAMPLES; i++) {
    const angle = GRAB_ANGLE * ((2 * i) / GRAB_SAMPLES - 1);
    const point = pointAt(chord, arc, angle);
    const offset = { x: point.x - pointer.x, y: point.y - pointer.y };
    const distance = Math.hypot(offset.x, offset.y);
    if (distance < nearest) {
      nearest = distance;
      grab = { angle, offset };
    }
  }
  return grab;
}

export function pullArc(source: Point, target: Point, grab: ArcGrab, pointer: Point): EdgeArc {
  const chord = chordOf(source, target);
  const rest = pointAt(chord, { bend: 0, lean: 0 }, grab.angle);
  const height = heightAt(grab.angle);
  const dx = pointer.x + grab.offset.x - rest.x;
  const dy = pointer.y + grab.offset.y - rest.y;
  return {
    bend: (dx * chord.normal.x + dy * chord.normal.y) / height,
    lean: (dx * chord.along.x + dy * chord.along.y) / height,
  };
}

export function settleArc({ bend, lean }: EdgeArc): EdgeArc | null {
  if (Math.abs(bend) < MIN_BEND) {
    return null;
  }
  return {
    bend: Math.round(clamp(bend, -MAX_BEND, MAX_BEND)),
    lean: Math.abs(lean) < MIN_LEAN ? 0 : Math.round(clamp(lean, -MAX_BEND, MAX_BEND)),
  };
}

export function newArc(source: Point, target: Point): EdgeArc {
  const length = Math.hypot(target.x - source.x, target.y - source.y);
  return { bend: Math.round(clamp(length * NEW_ARC_SHARE, MIN_BEND * 3, MAX_BEND)), lean: 0 };
}
