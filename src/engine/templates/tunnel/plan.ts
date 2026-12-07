import { EASE_IN_OUT, ramp } from "../../motion";
import type { Beat, OverlaySpec, Rect, Shot } from "../../types";
import { clamp } from "./space";

export type View = { w: number; h: number };
export type Side = "left" | "right";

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
  scale: number;
  changed: boolean;
  /** Номер сторінки в тунелі: росте з кожною зміною знімка. */
  station: number;
  /** Рух камери на початку біта: проліт до нової сторінки або крок убік під виноску. */
  moveStart: number;
  moveEnd: number;
  scrollStart: number;
  scrollFrom: number;
  scrollTo: number;
  scrollEnd: number;
  /** Прокрутка наприкінці біта: спокійні біти повільно їдуть далі. */
  rest: number;
  idle: boolean;
  overlay?: OverlayPlan;
  panelStart: number;
  calloutOn?: "page" | "overlay";
  /** Бік, у який камера відступає від сторінки, щоб звільнити поле для картки. */
  gutter?: Side;
  calloutIn: number;
  calloutOut: number;
  zoomUp?: number;
  zoomDown?: number;
  clickAt?: number;
  cursorFrom: number;
};

/** Скільки кадрів сцена летить до першої сторінки й скільки пролітає крізь останню. */
export type Budget = { enter: number; exit: number };

export const TRAVEL = 24;
export const STEP = 14;
export const CARD_IN = 12;
export const ZOOM_IN = 16;
export const ZOOM_OUT = 14;
export const PANEL_IN = 14;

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

function overlayTarget(overlay: OverlayPlan, target: string, view: View) {
  const r: Rect | undefined = overlay.shot.hotspots[target];
  if (!r) return undefined;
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

/**
 * Розклад бітів. У кожному біті рухи йдуть по черзі: проліт до сторінки → прокрутка (разом із
 * кроком камери вбік) → панель → наближення → виноска; курсор рушає, коли все стоїть.
 */
export function planBeats(
  beats: readonly Beat[],
  shots: Record<string, Shot>,
  view: View,
  budget: Budget,
): BeatPlan[] {
  const plans: BeatPlan[] = [];
  let at = 0;
  let station = 0;
  beats.forEach((beat, index) => {
    const prev = plans[index - 1] as BeatPlan | undefined;
    const d = Math.max(beat.durationInFrames, 1);
    const first = index === 0;
    const last = index === beats.length - 1;
    const shot = withSiblingHotspots(beat.shot, beats, shots);
    const scale = shot ? view.w / shot.width : 1;
    const changed = !!prev && prev.beat.shot !== beat.shot;
    if (changed) station += 1;
    const limit = shot ? maxScroll(shot, scale, view) : 0;
    // Той самий екран в іншому стані чекає в тунелі вже на потрібному місці; нова сторінка — з початку.
    const sameScreen = changed && !!shot && prev?.shot?.height === shot.height;
    const carried =
      !prev || (changed && !sameScreen) ? 0 : Math.min(prev.rest, limit);
    const wanted =
      shot && beat.scrollTo
        ? scrollTarget(shot, beat.scrollTo, scale, view)
        : undefined;
    const scrollTo = keepClickVisible(
      shot,
      beat.click,
      scale,
      wanted ?? carried,
      view,
    );
    const scrollFrom = sameScreen ? scrollTo : carried;
    const overlay = beat.overlay
      ? planOverlay(beat.overlay, shots, view, prev)
      : undefined;
    if (overlay?.keepIn && prev?.overlay) prev.overlay.keepOut = true;

    const zoom = !!beat.zoom && !!shot?.hotspots[beat.zoom];
    const click = !!beat.click && !!shot?.hotspots[beat.click] && d > 6;
    const target = beat.callout?.target;
    const onPage =
      target !== undefined && shot
        ? clipRect(
            viewRect(shot, target, scale, scrollTo, view) ?? {
              x: 0,
              y: 0,
              w: 0,
              h: 0,
            },
            view,
          )
        : undefined;
    const onOverlay =
      target !== undefined && !onPage && overlay
        ? overlayTarget(overlay, target, view)
        : undefined;
    const spot = onPage ?? onOverlay;
    const calloutOn = onPage ? "page" : onOverlay ? "overlay" : undefined;
    const gutter: Side | undefined =
      spot && !zoom
        ? spot.x + spot.w / 2 < view.w * 0.42
          ? "left"
          : "right"
        : undefined;
    const idle = !calloutOn && !zoom && !overlay && !click;

    const lead = first ? budget.enter : changed ? TRAVEL : 0;
    const scrollEnd =
      Math.abs(scrollTo - scrollFrom) > 1
        ? clamp(Math.round(d * 0.25), 16, zoom ? 18 : 26)
        : 0;
    const scrollStart = at + lead;
    const slides = !!overlay && !overlay.keepIn;
    const steps = lead === 0 && !!prev && prev.gutter !== gutter;
    let t = scrollStart + scrollEnd;
    let moveStart = at;
    let moveEnd = at + lead;
    let panelStart = at;
    if (steps && slides && gutter) {
      // Панель — відповідь на клік, тому виїжджає одразу; камера відступає вже після неї.
      panelStart = t + 2;
      moveStart = panelStart + PANEL_IN;
      moveEnd = moveStart + STEP;
      t = moveEnd;
    } else {
      if (steps) {
        moveEnd = at + Math.max(scrollEnd, STEP);
        t = Math.max(t, moveEnd);
      }
      if (slides) {
        panelStart = t + 2;
        t = panelStart + PANEL_IN;
      }
    }
    const ready = t;
    const zoomUp = zoom ? t : undefined;
    if (zoom) t += ZOOM_IN - 2;
    const calloutIn = Math.max(t, at + 3);
    const clickAt = click ? at + d - clamp(Math.round(d / 4), 2, 7) : undefined;
    const tail = last ? budget.exit + 4 : zoom ? ZOOM_OUT + 6 : 10;
    const calloutOut = Math.max(
      clickAt !== undefined ? clickAt - 1 : at + d - tail,
      calloutIn + CARD_IN,
    );
    const rest = idle
      ? clamp(scrollTo + Math.min(90, d * 0.8), 0, limit)
      : scrollTo;

    plans.push({
      beat,
      start: at,
      end: at + d,
      d,
      first,
      last,
      shot,
      scale,
      changed,
      station,
      moveStart,
      moveEnd,
      scrollStart,
      scrollFrom,
      scrollTo,
      scrollEnd,
      rest,
      idle,
      overlay,
      panelStart,
      calloutOn,
      gutter,
      calloutIn,
      calloutOut,
      zoomUp,
      zoomDown: zoom && !last ? at + d - ZOOM_OUT - 2 : undefined,
      clickAt,
      cursorFrom:
        clickAt === undefined
          ? at
          : Math.min(
              Math.max(
                clickAt - 22,
                ready + 1,
                calloutOn ? calloutIn + CARD_IN + 4 : 0,
              ),
              clickAt - 9,
            ),
    });
    at += d;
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

export function scrollAt(plan: BeatPlan, frame: number): number {
  const stop = plan.scrollStart + plan.scrollEnd;
  const base = plan.scrollEnd
    ? ramp(
        frame,
        plan.scrollStart,
        stop,
        plan.scrollFrom,
        plan.scrollTo,
        EASE_IN_OUT,
      )
    : plan.scrollTo;
  if (!plan.idle || plan.rest === plan.scrollTo) return base;
  const from = Math.min(stop + 10, plan.end - 1);
  return (
    base + ramp(frame, from, plan.end, 0, plan.rest - plan.scrollTo, (v) => v)
  );
}

export const zoomAt = (plan: BeatPlan, frame: number) =>
  plan.zoomUp === undefined
    ? 0
    : ramp(frame, plan.zoomUp, plan.zoomUp + ZOOM_IN, 0, 1, EASE_IN_OUT) *
      (plan.zoomDown === undefined
        ? 1
        : 1 -
          ramp(
            frame,
            plan.zoomDown,
            plan.zoomDown + ZOOM_OUT,
            0,
            1,
            EASE_IN_OUT,
          ));

export const calloutAmount = (plan: BeatPlan, frame: number) =>
  plan.calloutOn
    ? ramp(frame, plan.calloutIn, plan.calloutIn + 10) *
      (1 - ramp(frame, plan.calloutOut, plan.calloutOut + 8))
    : 0;

/** Наскільки панель виїхала: 0 — за краєм, 1 — на місці. */
export function panelAt(plan: BeatPlan, frame: number, stays: boolean) {
  const overlay = plan.overlay;
  if (!overlay) return 0;
  const shown = overlay.keepIn
    ? 1
    : ramp(frame, plan.panelStart, plan.panelStart + PANEL_IN);
  const hidden =
    overlay.keepOut || stays
      ? 0
      : ramp(frame, plan.end - 10, plan.end, 0, 1, EASE_IN_OUT);
  return shown * (1 - hidden);
}

/** Місце цілі виноски у вікні після прокрутки: на сторінці або на панелі. */
export function calloutRect(
  plan: BeatPlan,
  view: View,
  scroll = plan.scrollTo,
): Rect | undefined {
  const target = plan.beat.callout?.target;
  if (!target || !plan.calloutOn) return undefined;
  if (plan.calloutOn === "page") {
    const full = plan.shot
      ? viewRect(plan.shot, target, plan.scale, scroll, view)
      : undefined;
    return full ? clipRect(full, view) : undefined;
  }
  return plan.overlay ? overlayTarget(plan.overlay, target, view) : undefined;
}
