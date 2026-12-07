import type { Beat, OverlaySpec, Rect, Shot } from "../../types";
import { clamp } from "./iso";

export type View = { w: number; h: number };

export type OverlayPlan = {
  spec: OverlaySpec;
  shot: Shot;
  src: Rect;
  /** Місце панелі у вікні, коли вона вже виїхала. */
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
  scrollFrom: number;
  scrollTo: number;
  scrollEnd: number;
  /** Прокрутка наприкінці біта: спокійні біти повільно їдуть далі. */
  rest: number;
  idle: boolean;
  overlay?: OverlayPlan;
  calloutOn?: "page" | "overlay";
  calloutIn: number;
  calloutOut: number;
  zoomUp?: number;
  zoomDown?: number;
  explodeUp?: number;
  explodeDown?: number;
  clickAt?: number;
};

/** Скільки кадрів сцена стоїть в ізометрії на вході й виході: з них рахується частка «плоского» часу. */
export type Budget = { enter: number; exit: number };

export const RISE = 16;
/** Картка виноски з'являється стільки кадрів: доти сторінка стоїть нерухомо. */
export const CARD_IN = 14;
export const ZOOM_IN = 20;
const MIN_HOLD = 12;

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

export function pinnedTop(shot: Shot, scale: number, scroll: number): number {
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
      x: clamp(x, 0, view.w - w),
      y: clamp(y, 0, view.h - h),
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

const holdOf = (plan: BeatPlan, exit: number) =>
  plan.explodeUp === undefined
    ? 0
    : (plan.explodeDown ?? plan.end - exit) - plan.explodeUp - RISE;

function tiltedFrames(plans: readonly BeatPlan[], budget: Budget): number {
  const total = plans[plans.length - 1]?.end ?? 0;
  let count = 0;
  for (let frame = 0; frame < total; frame++) {
    const tilted =
      frame < budget.enter ||
      frame >= total - budget.exit ||
      plans.some(
        (plan) =>
          plan.explodeUp !== undefined &&
          frame >= plan.explodeUp + 4 &&
          frame < (plan.explodeDown ?? total) + RISE - 4,
      );
    if (tilted) count++;
  }
  return count;
}

// Сторінку має бути видно фронтально щонайменше половину сцени:
// спершу коротшають розкладання, потім зникають найкоротші.
function keepHalfFlat(plans: BeatPlan[], budget: Budget) {
  const total = plans[plans.length - 1]?.end ?? 0;
  for (let guard = 0; guard < 2000; guard++) {
    if (tiltedFrames(plans, budget) <= total / 2) return;
    const open = plans.filter((plan) => plan.explodeUp !== undefined);
    const long = open
      .filter((plan) => holdOf(plan, budget.exit) > MIN_HOLD)
      .sort((a, b) => holdOf(b, budget.exit) - holdOf(a, budget.exit))[0];
    if (long) {
      if (long.explodeDown !== undefined) long.explodeDown -= 1;
      else if (long.explodeUp !== undefined) long.explodeUp += 1;
      continue;
    }
    const drop = open
      .filter((plan) => !plan.first && !plan.last)
      .sort((a, b) => holdOf(a, budget.exit) - holdOf(b, budget.exit))[0];
    if (!drop) return;
    drop.explodeUp = undefined;
    drop.explodeDown = undefined;
  }
}

export function planBeats(
  beats: readonly Beat[],
  shots: Record<string, Shot>,
  view: View,
  budget?: Budget,
): BeatPlan[] {
  const plans: BeatPlan[] = [];
  const enter = budget?.enter ?? 0;
  const exit = budget?.exit ?? 0;
  let at = 0;
  beats.forEach((beat, index) => {
    const prev = plans[index - 1] as BeatPlan | undefined;
    const d = Math.max(beat.durationInFrames, 1);
    const first = index === 0;
    const last = index === beats.length - 1;
    const shot = withSiblingHotspots(beat.shot, beats, shots);
    const scale = shot ? view.w / shot.width : 1;
    const changed = !!prev && prev.beat.shot !== beat.shot;
    const limit = shot ? maxScroll(shot, scale, view) : 0;
    const keep =
      !changed ||
      !!beat.scrollTo ||
      (!!shot && prev?.shot?.height === shot.height);
    const scrollFrom = prev && keep ? Math.min(prev.rest, limit) : 0;
    const wanted =
      shot && beat.scrollTo
        ? scrollTarget(shot, beat.scrollTo, scale, view)
        : undefined;
    const scrollTo = keepClickVisible(
      shot,
      beat.click,
      scale,
      wanted ?? scrollFrom,
      view,
    );
    const scrollEnd =
      Math.abs(scrollTo - scrollFrom) > 1
        ? clamp(Math.round(d * 0.25), 16, 26)
        : 0;
    const overlay = beat.overlay
      ? planOverlay(beat.overlay, shots, view, prev)
      : undefined;
    if (overlay?.keepIn && prev?.overlay) prev.overlay.keepOut = true;

    const target = beat.callout?.target;
    const calloutOn =
      target === undefined
        ? undefined
        : shot?.hotspots[target]
          ? "page"
          : overlay?.shot.hotspots[target]
            ? "overlay"
            : undefined;
    const zoom = !!beat.zoom && !!shot?.hotspots[beat.zoom];
    const click = !!beat.click && !!shot?.hotspots[beat.click] && d > 6;
    const idle = !calloutOn && !zoom && !overlay && !click;
    const rest = idle
      ? clamp(scrollTo + Math.min(90, d * 0.8), 0, limit)
      : scrollTo;

    const slides = !!overlay && !overlay.keepIn;
    const tail = click ? 26 : last ? Math.max(exit - 2, 12) : zoom ? 22 : 12;
    const zoomUp = at + Math.max(scrollEnd - 16, 4);
    const settle = Math.max(
      scrollEnd - 4,
      slides ? 18 : changed && !prev?.beat.click ? 17 : 14,
    );
    // Виноска чекає, поки сторінка доїде, перегорнеться чи наблизиться: два рухи одразу не прочитати.
    const calloutIn = first
      ? at + Math.max(Math.round(enter * 0.9), 3)
      : zoom
        ? zoomUp + ZOOM_IN - 4
        : at + settle;
    const calloutOut = Math.max(at + d - tail, calloutIn + 12);
    const explodeUp = first
      ? at
      : calloutOn
        ? calloutIn + CARD_IN
        : at + settle;
    const explodeDown = last ? undefined : calloutOut - RISE;
    const hold =
      (explodeDown ?? at + d - exit) - explodeUp - (first ? enter : RISE);
    const explode = (!!calloutOn || !!overlay) && !zoom && hold >= MIN_HOLD;

    plans.push({
      beat,
      start: at,
      end: at + d,
      d,
      first,
      last,
      shot,
      prev,
      scale,
      changed,
      byClick: changed && !!prev?.beat.click,
      scrollFrom,
      scrollTo,
      scrollEnd,
      rest,
      idle,
      overlay,
      calloutOn,
      calloutIn,
      calloutOut,
      zoomUp: zoom ? zoomUp : undefined,
      zoomDown: zoom && !last ? at + d - 18 : undefined,
      explodeUp: explode ? explodeUp : undefined,
      explodeDown: explode ? explodeDown : undefined,
      clickAt: click ? at + d - clamp(Math.round(d / 4), 2, 7) : undefined,
    });
    at += d;
  });
  if (budget) keepHalfFlat(plans, budget);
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

// Вузький заголовок секції чи дрібна іконка окремим шаром виглядають смужкою або цяткою:
// заголовок тягне за собою блок під ним, дрібний елемент — поле довкола.
function widen(r: Rect, view: View): Rect {
  if (r.w >= view.w * 0.5 && r.h < 110) {
    const h = Math.max(r.h, Math.min(view.h - r.y - 20, r.w * 0.3));
    return { ...r, h };
  }
  if (Math.min(r.w, r.h) >= 120) return r;
  const w = Math.max(r.w + 48, 220);
  const h = Math.max(r.h + 48, 130);
  return {
    x: clamp(r.x + r.w / 2 - w / 2, 0, view.w - w),
    y: clamp(r.y + r.h / 2 - h / 2, 0, view.h - h),
    w,
    h,
  };
}

export type PageTarget = {
  full: Rect;
  tight: Rect;
  wide: Rect;
  big: boolean;
};

/** Ціль виноски на сторінці: точний прямокутник і розширений, який піднімається окремим шаром. */
export function pageTarget(
  plan: BeatPlan,
  view: View,
  scroll: number,
): PageTarget | undefined {
  const target = plan.beat.callout?.target;
  if (!target || plan.calloutOn !== "page" || !plan.shot) return undefined;
  const full = viewRect(plan.shot, target, plan.scale, scroll, view);
  const src: Rect | undefined = plan.shot.hotspots[target];
  if (!full || !src) return undefined;
  const tight = clipRect(full, view);
  if (!tight) return undefined;
  const wide = pinned(plan.shot, src)
    ? tight
    : (clipRect(widen(full, view), view) ?? tight);
  return {
    full,
    tight,
    wide,
    big: tight.w * tight.h > view.w * view.h * 0.7,
  };
}

/** Місце цілі виноски у вікні після прокрутки. */
export function calloutRect(plan: BeatPlan, view: View): Rect | undefined {
  const target = plan.beat.callout?.target;
  if (!target || !plan.calloutOn) return undefined;
  if (plan.calloutOn === "page")
    return pageTarget(plan, view, plan.scrollTo)?.tight;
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
