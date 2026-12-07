import type { Beat, OverlaySpec, Rect, Shot } from "../../types";

export type View = { w: number; h: number };

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export type OverlayPlan = {
  spec: OverlaySpec;
  shot: Shot;
  src: Rect;
  /** Місце панелі у вікні, коли вона вже лягла. */
  rect: Rect;
  scale: number;
  keepIn: boolean;
  keepOut: boolean;
};

export type BeatPlan = {
  beat: Beat;
  start: number;
  end: number;
  d: number;
  first: boolean;
  last: boolean;
  shot?: Shot;
  prev?: BeatPlan;
  scale: number;
  changed: boolean;
  byClick: boolean;
  /** Скільки кадрів від початку біта картка ще летить або перевертається. */
  swap: number;
  scrollFrom: number;
  scrollTo: number;
  scrollStart: number;
  scrollEnd: number;
  overlay?: OverlayPlan;
  overlayIn: number;
  calloutOn?: "page" | "overlay";
  calloutIn: number;
  calloutOut: number;
  zoomUp?: number;
  zoomDown?: number;
  clickAt?: number;
  cursorFrom?: number;
};

export type Timing = {
  /** Перша картка лягає на стіл за стільки кадрів. */
  enter: number;
  /** Наприкінці сцени картка стільки кадрів відлітає. */
  exit: number;
};

export const FLIP = 16;
export const DEAL = 20;
export const CARD_IN = 12;
export const CARD_OUT = 9;
export const ZOOM_IN = 16;
export const ZOOM_OUT = 12;
export const PANEL_IN = 16;

const inside = (r: Rect, outer: Rect) =>
  r.x >= outer.x - 1 &&
  r.y >= outer.y - 1 &&
  r.x + r.w <= outer.x + outer.w + 1 &&
  r.y + r.h <= outer.y + outer.h + 1;

const pinned = (shot: Shot, r: Rect) => {
  const header: Rect | undefined = shot.hotspots.header;
  const bar: Rect | undefined = shot.hotspots.bottomBar;
  return (!!header && inside(r, header)) || (!!bar && inside(r, bar));
};

function pinnedTop(shot: Shot, scale: number, scroll: number): number {
  const header: Rect | undefined = shot.hotspots.header;
  return header ? Math.max(header.y * scale - scroll, 0) : 0;
}

export function maxScroll(shot: Shot, scale: number, view: View): number {
  const bar: Rect | undefined = shot.hotspots.bottomBar;
  return Math.max(shot.height * scale - (bar ? bar.h * scale : 0) - view.h, 0);
}

/** Елемент сторінки в координатах вікна; враховує, що шапка й нижня панель липнуть до країв. */
export function viewRect(
  shot: Shot,
  name: string,
  scale: number,
  scroll: number,
  view: View,
): Rect | undefined {
  const r: Rect | undefined = shot.hotspots[name];
  if (!r) return undefined;
  const header: Rect | undefined = shot.hotspots.header;
  const bar: Rect | undefined = shot.hotspots.bottomBar;
  let y = r.y * scale - scroll;
  if (header && inside(r, header))
    y = pinnedTop(shot, scale, scroll) + (r.y - header.y) * scale;
  else if (bar && inside(r, bar)) y = view.h - (bar.y + bar.h - r.y) * scale;
  return { x: r.x * scale, y, w: r.w * scale, h: r.h * scale };
}

export function clipRect(r: Rect, view: View): Rect | undefined {
  const x = Math.max(r.x, 0);
  const y = Math.max(r.y, 0);
  const w = Math.min(r.x + r.w, view.w) - x;
  const h = Math.min(r.y + r.h, view.h) - y;
  return w > 4 && h > 4 ? { x, y, w, h } : undefined;
}

function scrollTarget(
  shot: Shot,
  name: string,
  scale: number,
  view: View,
): number | undefined {
  const r: Rect | undefined = shot.hotspots[name];
  if (!r || pinned(shot, r)) return undefined;
  const header: Rect | undefined = shot.hotspots.header;
  const headerHeight = header ? header.h * scale : 0;
  const top = Math.max(headerHeight + 28, view.h / 3 - (r.h * scale) / 2);
  return clamp(r.y * scale - top, 0, maxScroll(shot, scale, view));
}

function planOverlay(
  spec: OverlaySpec,
  shots: Record<string, Shot>,
  view: View,
  prev: BeatPlan | undefined,
): OverlayPlan | undefined {
  const shot: Shot | undefined = shots[spec.shot];
  const src: Rect | undefined = shot?.hotspots[spec.hotspot];
  if (!shot || !src) return undefined;
  const base = view.w / shot.width;
  const scale =
    base * Math.min(1, view.h / (src.h * base), view.w / (src.w * base));
  const w = src.w * scale;
  const h = src.h * scale;
  const right = (shot.width - src.x - src.w) * scale;
  const bottom = (shot.height - src.y - src.h) * scale;
  const x =
    spec.from === "right"
      ? view.w - right - w
      : spec.from === "left"
        ? src.x * scale
        : src.x * base + (src.w * base - w) / 2;
  const y = spec.from === "bottom" ? view.h - bottom - h : src.y * scale;
  const before = prev?.overlay?.spec;
  return {
    spec,
    shot,
    src,
    rect: {
      x: clamp(x, 0, Math.max(view.w - w, 0)),
      y: clamp(y, 0, Math.max(view.h - h, 0)),
      w,
      h,
    },
    scale,
    keepIn:
      !!before && before.shot === spec.shot && before.hotspot === spec.hotspot,
    keepOut: false,
  };
}

// Той самий екран в іншому стані (інший колір, фільтр) часто знято без розмітки:
// елемент, якого бракує, береться зі знімка такого самого розміру в цій же сцені.
function withSiblingHotspots(
  name: string,
  beats: readonly Beat[],
  shots: Record<string, Shot>,
): Shot | undefined {
  const shot: Shot | undefined = shots[name];
  if (!shot) return undefined;
  const hotspots: Record<string, Rect> = {};
  for (const beat of beats) {
    const other: Shot | undefined = shots[beat.shot];
    if (
      !other ||
      other === shot ||
      other.width !== shot.width ||
      other.height !== shot.height
    )
      continue;
    for (const key of Object.keys(other.hotspots))
      if (!(key in hotspots)) hotspots[key] = other.hotspots[key] as Rect;
  }
  return { ...shot, hotspots: { ...hotspots, ...shot.hotspots } };
}

function keepClickVisible(
  shot: Shot | undefined,
  click: string | undefined,
  scale: number,
  scroll: number,
  view: View,
): number {
  const r: Rect | undefined = shot && click ? shot.hotspots[click] : undefined;
  if (!shot || !r || pinned(shot, r)) return scroll;
  const header: Rect | undefined = shot.hotspots.header;
  const bar: Rect | undefined = shot.hotspots.bottomBar;
  const top = (header ? header.h * scale : 0) + 24;
  const bottom = view.h - (bar ? bar.h * scale : 0) - 90 - r.h * scale;
  const y = r.y * scale - scroll;
  const next =
    y > bottom ? scroll + y - bottom : y < top ? scroll + y - top : scroll;
  return clamp(next, 0, maxScroll(shot, scale, view));
}

/** Розклад бітів: у кожну мить рухається щось одне — картка, прокрутка, камера, панель, виноска або курсор. */
export function planBeats(
  beats: readonly Beat[],
  shots: Record<string, Shot>,
  view: View,
  timing: Timing,
): BeatPlan[] {
  const plans: BeatPlan[] = [];
  let at = 0;
  beats.forEach((beat, index) => {
    const prev = plans[index - 1] as BeatPlan | undefined;
    const d = Math.max(beat.durationInFrames, 1);
    const first = index === 0;
    const last = index === beats.length - 1;
    const end = at + d;
    const shot = withSiblingHotspots(beat.shot, beats, shots);
    const scale = shot ? view.w / shot.width : 1;
    const changed = !!prev && prev.beat.shot !== beat.shot;
    const byClick = changed && !!prev?.beat.click;
    const limit = shot ? maxScroll(shot, scale, view) : 0;
    const keep =
      !!prev && (!changed || (!!shot && prev.shot?.height === shot.height));
    const base = prev && keep ? Math.min(prev.scrollTo, limit) : 0;
    const wanted =
      shot && beat.scrollTo
        ? scrollTarget(shot, beat.scrollTo, scale, view)
        : undefined;
    const scrollTo = keepClickVisible(
      shot,
      beat.click,
      scale,
      wanted ?? base,
      view,
    );
    // Нова картка лягає вже на потрібному місці сторінки: окремої прокрутки після роздачі немає.
    const scrollFrom = first || changed ? scrollTo : base;

    const swap = Math.min(
      first ? timing.enter : changed ? (byClick ? FLIP : DEAL) : 0,
      d,
    );
    const calm = at + swap;
    const zoom = !!beat.zoom && !!shot?.hotspots[beat.zoom];
    const moves = Math.abs(scrollTo - scrollFrom) > 1;
    const scrollStart = calm + 2;
    const scrollEnd = moves
      ? scrollStart + (zoom ? 16 : clamp(Math.round(d * 0.2), 14, 24))
      : calm;

    const overlay = beat.overlay
      ? planOverlay(beat.overlay, shots, view, prev)
      : undefined;
    if (overlay?.keepIn && prev?.overlay) prev.overlay.keepOut = true;
    const slides = !!overlay && !overlay.keepIn;
    const overlayIn = scrollEnd + 2;

    const zoomUp = scrollEnd + (moves ? 0 : 2);
    const ready = Math.max(
      scrollEnd,
      slides ? overlayIn + PANEL_IN : 0,
      zoom ? zoomUp + ZOOM_IN : 0,
    );

    const target = beat.callout?.target;
    const calloutOn =
      target === undefined
        ? undefined
        : shot?.hotspots[target]
          ? "page"
          : overlay?.shot.hotspots[target]
            ? "overlay"
            : undefined;
    const calloutIn = ready + 2;

    const click = !!beat.click && !!shot?.hotspots[beat.click] && d > 6;
    const clickAt = click ? end - clamp(Math.round(d / 4), 2, 7) : undefined;
    // Курсор рушає, коли виноску вже встигли прочитати.
    const cursorFrom =
      clickAt === undefined
        ? undefined
        : Math.max(
            at + 1,
            Math.min(
              clickAt - 10,
              Math.max(
                clickAt - 21,
                calloutOn ? calloutIn + CARD_IN + 50 : ready + 2,
              ),
            ),
          );
    const zoomDown = !zoom
      ? undefined
      : cursorFrom !== undefined
        ? cursorFrom - ZOOM_OUT
        : end - (last ? timing.exit : 0) - ZOOM_OUT;
    const calloutOut = Math.max(
      calloutIn + CARD_IN,
      zoomDown !== undefined
        ? zoomDown - 2
        : clickAt !== undefined
          ? clickAt - 2
          : end - (last ? timing.exit + CARD_OUT + 1 : CARD_OUT + 2),
    );

    plans.push({
      beat,
      start: at,
      end,
      d,
      first,
      last,
      shot,
      prev,
      scale,
      changed,
      byClick,
      swap,
      scrollFrom,
      scrollTo,
      scrollStart,
      scrollEnd,
      overlay,
      overlayIn,
      calloutOn,
      calloutIn,
      calloutOut,
      zoomUp: zoom ? zoomUp : undefined,
      zoomDown: zoom ? Math.max(zoomDown ?? end, zoomUp + ZOOM_IN) : undefined,
      clickAt,
      cursorFrom,
    });
    at = end;
  });
  return plans;
}

export function currentPlan(
  plans: readonly BeatPlan[],
  frame: number,
): BeatPlan | undefined {
  let found: BeatPlan | undefined = plans[0];
  for (const plan of plans) if (plan.start <= frame) found = plan;
  return found;
}

/** Місце цілі виноски у вікні після прокрутки: на сторінці або на панелі поверх неї. */
export function calloutRect(plan: BeatPlan, view: View): Rect | undefined {
  const target = plan.beat.callout?.target;
  if (!target || !plan.calloutOn) return undefined;
  if (plan.calloutOn === "page") {
    const full = plan.shot
      ? viewRect(plan.shot, target, plan.scale, plan.scrollTo, view)
      : undefined;
    return full ? clipRect(full, view) : undefined;
  }
  const overlay = plan.overlay;
  const r: Rect | undefined = overlay?.shot.hotspots[target];
  if (!overlay || !r) return undefined;
  return clipRect(
    {
      x: overlay.rect.x + (r.x - overlay.src.x) * overlay.scale,
      y: overlay.rect.y + (r.y - overlay.src.y) * overlay.scale,
      w: r.w * overlay.scale,
      h: r.h * overlay.scale,
    },
    view,
  );
}
