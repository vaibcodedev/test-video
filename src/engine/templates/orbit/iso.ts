import type { Rect } from "../../types";

/** Аксонометрична «камера»: точка площини (px, py) стоїть у точці кадру (cx, cy). Кути в градусах. */
export type Pose = {
  cx: number;
  cy: number;
  s: number;
  ax: number;
  az: number;
  px: number;
  py: number;
};

export type Pt = { x: number; y: number };
export type Box = { l: number; t: number; r: number; b: number };

const RAD = Math.PI / 180;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(Math.max(v, lo), Math.max(lo, hi));

export function basis(p: Pose) {
  const ca = Math.cos(p.ax * RAD);
  const sa = Math.sin(p.ax * RAD);
  const cz = Math.cos(p.az * RAD);
  const sz = Math.sin(p.az * RAD);
  return {
    a: p.s * cz,
    b: p.s * sz * ca,
    c: -p.s * sz,
    d: p.s * cz * ca,
    lift: p.s * sa,
    depthX: sz * sa,
    depthY: cz * sa,
    depthZ: ca,
  };
}

export function project(p: Pose, x: number, y: number, z = 0): Pt {
  const m = basis(p);
  const dx = x - p.px;
  const dy = y - p.py;
  return {
    x: p.cx + m.a * dx + m.c * dy,
    y: p.cy + m.b * dx + m.d * dy - m.lift * z,
  };
}

export function unproject(p: Pose, sx: number, sy: number, z = 0): Pt {
  const m = basis(p);
  const u = sx - p.cx;
  const v = sy - p.cy + m.lift * z;
  const det = m.a * m.d - m.b * m.c || 1e-6;
  return {
    x: p.px + (m.d * u - m.c * v) / det,
    y: p.py + (m.a * v - m.b * u) / det,
  };
}

/** Що більше значення, то ближче точка до глядача: за ним сортуються шари. */
export function depth(p: Pose, x: number, y: number, z = 0): number {
  const m = basis(p);
  return m.depthX * (x - p.px) + m.depthY * (y - p.py) + m.depthZ * z;
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    cx: mix(a.cx, b.cx, t),
    cy: mix(a.cy, b.cy, t),
    s: mix(a.s, b.s, t),
    ax: mix(a.ax, b.ax, t),
    az: mix(a.az, b.az, t),
    px: mix(a.px, b.px, t),
    py: mix(a.py, b.py, t),
  };
}

export function corners(p: Pose, r: Rect, z = 0): Pt[] {
  return [
    project(p, r.x, r.y, z),
    project(p, r.x + r.w, r.y, z),
    project(p, r.x + r.w, r.y + r.h, z),
    project(p, r.x, r.y + r.h, z),
  ];
}

export function bounds(points: Pt[]): Box {
  return points.reduce<Box>(
    (box, pt) => ({
      l: Math.min(box.l, pt.x),
      t: Math.min(box.t, pt.y),
      r: Math.max(box.r, pt.x),
      b: Math.max(box.b, pt.y),
    }),
    { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity },
  );
}

export const matrixCss = (p: Pose, x: number, y: number, z = 0) => {
  const m = basis(p);
  const o = project(p, x, y, z);
  return `matrix(${[m.a, m.b, m.c, m.d, o.x, o.y].map((v) => v.toFixed(5)).join(",")})`;
};
