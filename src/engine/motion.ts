import { Easing, interpolate } from "remotion";

export const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.25, 1);

/** Значення між `a` і `b`, поки кадр іде від `from` до `to`; поза відрізком не виходить за межі. */
export function ramp(
  frame: number,
  from: number,
  to: number,
  a = 0,
  b = 1,
  easing: (t: number) => number = EASE_OUT,
): number {
  // Відрізок нульової довжини — це миттєвий стрибок; interpolate() на ньому кидає помилку.
  if (to <= from) return frame >= to ? b : a;
  return interpolate(frame, [from, to], [a, b], { ...CLAMP, easing });
}

/** Кілька ключових кадрів підряд: [[кадр, значення], …]. */
export function track(
  frame: number,
  keys: readonly (readonly [number, number])[],
  easing: (t: number) => number = EASE_IN_OUT,
): number {
  return interpolate(
    frame,
    keys.map(([at]) => at),
    keys.map(([, value]) => value),
    { ...CLAMP, easing },
  );
}
