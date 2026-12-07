export type Vec = { x: number; y: number; z: number };

/** Камера: точка, з якої дивимось, поворот у радіанах і центр кадру на екрані. */
export type Cam = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  cx: number;
  cy: number;
};

export const FOCAL = 1500;
export const TAU = Math.PI * 2;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp = (value: number, lo = 0, hi = 1) =>
  Math.min(Math.max(value, lo), hi);

export const smooth = (t: number) => t * t * (3 - 2 * t);

export const fract = (value: number) => value - Math.floor(value);

/** Стале «випадкове» число 0…1 за номером елемента. */
export const rnd = (index: number, salt = 0) =>
  fract(Math.sin(index * 127.1 + salt * 311.7) * 43758.5453);

export const alpha = (value: number) =>
  Math.round(clamp(value) * 255)
    .toString(16)
    .padStart(2, "0");

export type Seen = { x: number; y: number; k: number };

/** Точка простору на екрані; `k` — масштаб на цій глибині, 0 — точка за камерою. */
export function view(cam: Cam, point: Vec): Seen {
  const dx = point.x - cam.x;
  const dy = point.y - cam.y;
  const dz = point.z - cam.z;
  const cosY = Math.cos(cam.yaw);
  const sinY = Math.sin(cam.yaw);
  const x = dx * cosY - dz * sinY;
  const depth = dx * sinY + dz * cosY;
  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  const y = dy * cosP - depth * sinP;
  const z = dy * sinP + depth * cosP;
  if (FOCAL + z < 60) return { x: cam.cx, y: cam.cy, k: 0 };
  const k = FOCAL / (FOCAL + z);
  return { x: cam.cx + x * k, y: cam.cy + y * k, k };
}
