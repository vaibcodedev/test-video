import type { Rect } from "../../types";

/** Фокусна відстань камери: площина на відстані F видна в масштабі 1. */
export const F = 1000;

export type Pt = { x: number; y: number };
export type P3 = { x: number; y: number; z: number };
export type Cam = P3;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(Math.max(v, lo), Math.max(lo, hi));

export const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  z: mix(a.z, b.z, t),
});

export const depthScale = (dz: number) => F / Math.max(F + dz, 40);

/** Точка світу в кадрі: камера дивиться вздовж осі Z, точка сходу — `vp`. */
export function place(cam: Cam, vp: Pt, p: P3) {
  const dz = p.z - cam.z;
  const s = depthScale(dz);
  return { x: vp.x + (p.x - cam.x) * s, y: vp.y + (p.y - cam.y) * s, s, dz };
}

/** Камера, з якої точка `p` стоїть у точці кадру `at` у масштабі `s`. */
export function camFor(p: P3, at: Pt, s: number, vp: Pt): Cam {
  return {
    x: p.x - (at.x - vp.x) / s,
    y: p.y - (at.y - vp.y) / s,
    z: p.z - F * (1 / s - 1),
  };
}

/** Прямокутник фронтальної площини (лівий верхній кут `origin`) у координатах кадру. */
export function screenRect(cam: Cam, vp: Pt, origin: P3, r: Rect): Rect {
  const at = place(cam, vp, {
    x: origin.x + r.x,
    y: origin.y + r.y,
    z: origin.z,
  });
  return { x: at.x, y: at.y, w: r.w * at.s, h: r.h * at.s };
}

/** Колір теми «#rrggbb» з прозорістю 0…1. */
export const alpha = (color: string, value: number) =>
  `${color}${Math.round(clamp(value, 0, 1) * 255)
    .toString(16)
    .padStart(2, "0")}`;
