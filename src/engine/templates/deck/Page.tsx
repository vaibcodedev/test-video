import { useMemo } from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";

import { Cursor, type CursorPoint } from "../../components/Cursor";
import { Sfx } from "../../components/Sfx";
import { ShotView } from "../../components/ShotView";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useTheme } from "../../project";
import type { Rect } from "../../types";
import {
  type BeatPlan,
  calloutRect,
  CARD_IN,
  CARD_OUT,
  currentPlan,
  type OverlayPlan,
  PANEL_IN,
  type View,
  viewRect,
} from "./plan";

export const NOTE_W = 420;

/** Місце картки-виноски в координатах вікна сторінки; `k` — множник розміру, коли камера наближена. */
export type Note = { x: number; y: number; k: number };

export const noteSize = (title: string, text: string | undefined) => ({
  w: NOTE_W,
  h:
    44 +
    Math.ceil(title.length / 19) * 29 +
    (text ? 8 + Math.ceil(text.length / 30) * 29 : 0),
});

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Найкраще місце для картки біля цілі: не на самій цілі, не на підписі сцени й у межах кадру. */
export function placeNote(
  target: Rect,
  size: { w: number; h: number },
  bounds: Rect,
  view: View,
  avoid: readonly Rect[],
  gap: number,
): { x: number; y: number } {
  const { w, h } = size;
  const cx = target.x + target.w / 2 - w / 2;
  const cy = target.y + target.h / 2 - h / 2;
  const r = target.x + target.w;
  const b = target.y + target.h;
  const options: [number, number][] = [
    [r + gap, cy],
    [target.x - gap - w, cy],
    [cx, b + gap],
    [r - w, b + gap],
    [target.x, b + gap],
    [cx, target.y - gap - h],
    [r - w, target.y - gap - h],
    [target.x, target.y - gap - h],
    [r - w - gap, b - h - gap],
    [target.x + gap, b - h - gap],
    [r - w - gap, target.y + gap],
  ];
  const area = w * h;
  const page: Rect = { x: 0, y: 0, w: view.w, h: view.h };
  let best = { x: options[0]?.[0] ?? 0, y: options[0]?.[1] ?? 0 };
  let bestCost = Infinity;
  options.forEach(([ox, oy], index) => {
    const x = Math.min(Math.max(ox, bounds.x), bounds.x + bounds.w - w);
    const y = Math.min(Math.max(oy, bounds.y), bounds.y + bounds.h - h);
    const box = { x, y, w, h };
    const cost =
      overlap(box, target) / area +
      avoid.reduce((sum, item) => sum + (2 * overlap(box, item)) / area, 0) +
      0.3 * (1 - overlap(box, page) / area) +
      Math.hypot(x - ox, y - oy) / 300 +
      index * 0.01;
    if (cost < bestCost) {
      bestCost = cost;
      best = { x, y };
    }
  });
  return best;
}

export const scrollAt = (plan: BeatPlan, frame: number) =>
  ramp(
    frame,
    plan.scrollStart,
    Math.max(plan.scrollEnd, plan.scrollStart + 1),
    plan.scrollFrom,
    plan.scrollTo,
    EASE_IN_OUT,
  );

export const calloutAmount = (plan: BeatPlan, frame: number) =>
  plan.calloutOn
    ? ramp(frame, plan.calloutIn, plan.calloutIn + CARD_IN) *
      (1 - ramp(frame, plan.calloutOut, plan.calloutOut + CARD_OUT))
    : 0;

function overlayAmount(plan: BeatPlan, frame: number): number {
  const overlay = plan.overlay;
  if (!overlay || frame < plan.start) return 0;
  const enter = overlay.keepIn
    ? 1
    : ramp(frame, plan.overlayIn, plan.overlayIn + PANEL_IN);
  const leave =
    overlay.keepOut || plan.last ? 0 : ramp(frame, plan.end, plan.end + 10);
  return enter * (1 - leave);
}

type Click = { frame: number; from: number };

function cursorTrack(plans: readonly BeatPlan[], view: View) {
  const points: CursorPoint[] = [];
  const clicks: Click[] = [];
  let pos = { x: view.w * 0.62, y: view.h * 0.72 };
  for (const plan of plans) {
    if (plan.clickAt === undefined || !plan.shot || !plan.beat.click) continue;
    const rect = viewRect(
      plan.shot,
      plan.beat.click,
      plan.scale,
      plan.scrollTo,
      view,
    );
    if (!rect) continue;
    const at = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
    const from = plan.cursorFrom ?? plan.clickAt - 12;
    points.push(
      { frame: from, ...pos },
      { frame: plan.clickAt - 2, ...at },
      { frame: plan.clickAt + 20, ...at },
    );
    clicks.push({ frame: plan.clickAt, from });
    pos = at;
  }
  return { points, clicks };
}

// Панель прилітає збоку окремою карткою й лягає на сторінку.
function panelStyle(overlay: OverlayPlan, amount: number): React.CSSProperties {
  const { rect, spec } = overlay;
  const hidden = 1 - amount;
  const far = (size: number) => hidden * (size * 0.7 + 90);
  const [dx, dy] =
    spec.from === "right"
      ? [far(rect.w), 0]
      : spec.from === "left"
        ? [-far(rect.w), 0]
        : spec.from === "bottom"
          ? [0, far(rect.h)]
          : [0, -far(rect.h)];
  const turn =
    spec.from === "left" || spec.from === "top" ? -7 * hidden : 7 * hidden;
  return {
    position: "absolute",
    left: rect.x,
    top: rect.y,
    width: rect.w,
    height: rect.h,
    overflow: "hidden",
    translate: `${dx}px ${dy}px`,
    rotate: `${turn}deg`,
    opacity: ramp(amount, 0, 0.3),
  };
}

type PageProps = {
  readonly plans: readonly BeatPlan[];
  readonly view: View;
  readonly radius: number | string;
  readonly notes: readonly (Note | undefined)[];
  /** `prev` — картка ще показує попередню сторінку (перша половина перевороту). */
  readonly face?: "now" | "prev";
};

/** Сторінка на картці: прокрутка, піднята ціль виноски, панелі-картки, курсор і сама виноска. */
export const Page: React.FC<PageProps> = ({
  plans,
  view,
  radius,
  notes,
  face = "now",
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const { points, clicks } = useMemo(
    () => cursorTrack(plans, view),
    [plans, view],
  );
  const plan = currentPlan(plans, frame);
  if (!plan) return null;

  const old = face === "prev" ? plan.prev : undefined;
  const shot = (old ?? plan).shot;
  const scroll = old ? old.scrollTo : scrollAt(plan, frame);
  const callout = old ? 0 : calloutAmount(plan, frame);
  const aim = callout > 0 ? calloutRect(plan, view) : undefined;
  const lifted = aim && plan.calloutOn === "page" ? aim : undefined;
  const big = !!lifted && lifted.w * lifted.h > view.w * view.h * 0.45;
  const note = notes[plans.indexOf(plan)];
  const spec = plan.beat.callout;

  const overlays = plans
    .map((item) => ({ item, amount: overlayAmount(item, frame) }))
    .filter(({ amount }) => amount > 0);
  const scrim = Math.max(
    lifted ? callout * (big ? 0.3 : 0.5) : 0,
    ...overlays.map(({ amount }) => amount * 0.55),
  );
  const cursor = Math.max(
    0,
    ...clicks.map(
      (click) =>
        ramp(frame, click.from - 2, click.from + 4) *
        (1 - ramp(frame, click.frame + 9, click.frame + 16)),
    ),
  );
  const enter = ramp(frame, plan.calloutIn, plan.calloutIn + CARD_IN);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: view.w,
        height: view.h,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          borderRadius: radius,
          backgroundColor: colors.page,
        }}
      >
        {shot ? (
          <ShotView
            shot={shot}
            width={view.w}
            height={view.h}
            scroll={scroll}
          />
        ) : null}
        {scrim > 0 ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: colors.page,
              opacity: scrim,
            }}
          />
        ) : null}
      </div>

      {lifted && shot ? (
        <div
          style={{
            position: "absolute",
            left: lifted.x,
            top: lifted.y,
            width: lifted.w,
            height: lifted.h,
            overflow: "hidden",
            borderRadius: 12,
            scale: big ? 1 : 1 + 0.035 * callout,
            boxShadow: `0 0 0 ${2.5 * callout}px ${colors.accent}, 0 ${26 * callout}px ${60 * callout}px -8px rgba(0,0,0,${0.8 * callout})`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: -lifted.x,
              top: -lifted.y,
              width: view.w,
              height: view.h,
            }}
          >
            <ShotView
              shot={shot}
              width={view.w}
              height={view.h}
              scroll={scroll}
            />
          </div>
        </div>
      ) : null}

      {overlays.map(({ item, amount }) => {
        const overlay = item.overlay;
        if (!overlay) return null;
        return (
          <div
            key={item.start}
            style={{
              ...panelStyle(overlay, amount),
              borderRadius: 18,
              boxShadow: `0 0 0 1px ${colors.ink}26, 0 30px 80px -10px rgba(0,0,0,0.85)`,
            }}
          >
            <Img
              src={staticFile(overlay.shot.file)}
              style={{
                position: "absolute",
                left: -overlay.src.x * overlay.scale,
                top: -overlay.src.y * overlay.scale,
                width: overlay.shot.width * overlay.scale,
                maxWidth: "none",
              }}
            />
          </div>
        );
      })}

      {aim && plan.calloutOn === "overlay" ? (
        <div
          style={{
            position: "absolute",
            left: aim.x,
            top: aim.y,
            width: aim.w,
            height: aim.h,
            borderRadius: 18,
            boxShadow: `inset 0 0 0 ${3 * callout}px ${colors.accent}`,
            opacity: callout,
          }}
        />
      ) : null}

      {points.length > 0 && cursor > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: view.w,
            height: view.h,
            opacity: cursor,
          }}
        >
          <Cursor points={points} clicks={clicks.map((click) => click.frame)} />
        </div>
      ) : null}

      {note && spec && aim ? (
        <div
          style={{
            position: "absolute",
            left: note.x,
            top: note.y,
            width: NOTE_W,
            transformOrigin: "0 0",
            transform: `scale(${note.k}) translate(${(1 - enter) * 34}px, ${(1 - enter) * 26}px) rotate(${(1 - enter) * 5}deg)`,
            opacity: callout,
            padding: "20px 24px 24px",
            borderRadius: 20,
            background: `linear-gradient(160deg, ${colors.chip}, ${colors.card})`,
            boxShadow: `inset 0 0 0 1px ${colors.ink}30, inset 0 3px 0 ${colors.accent}, 0 30px 70px -18px rgba(0,0,0,0.9)`,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: colors.accent,
                boxShadow: `0 0 14px ${colors.accent}`,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: fonts.head,
                fontWeight: 600,
                fontSize: 24,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                color: colors.ink,
              }}
            >
              {spec.title}
            </span>
          </div>
          {spec.text ? (
            <span
              style={{
                fontFamily: fonts.text,
                fontWeight: 500,
                fontSize: 22,
                lineHeight: 1.3,
                color: `${colors.ink}d0`,
              }}
            >
              {spec.text}
            </span>
          ) : null}
        </div>
      ) : null}

      {plans.map((item) =>
        item.clickAt !== undefined ? (
          <Sfx
            key={`click-${item.start}`}
            name="mouse-click"
            at={item.clickAt}
            volume={0.5}
          />
        ) : null,
      )}
      {plans.map((item) =>
        item.overlay && !item.overlay.keepIn ? (
          <Sfx
            key={`panel-${item.start}`}
            name="switch"
            at={item.overlayIn}
            volume={0.4}
          />
        ) : null,
      )}
    </div>
  );
};

/** Місця виносок для всіх бітів сцени. */
export function placeNotes(
  plans: readonly BeatPlan[],
  view: View,
  frameOf: (plan: BeatPlan) => {
    bounds: Rect;
    k: number;
    avoid: readonly Rect[];
  },
): (Note | undefined)[] {
  return plans.map((plan) => {
    const spec = plan.beat.callout;
    const target = calloutRect(plan, view);
    if (!spec || !target) return undefined;
    const { bounds, k, avoid } = frameOf(plan);
    const size = noteSize(spec.title, spec.text);
    const click =
      plan.shot && plan.beat.click && plan.clickAt !== undefined
        ? viewRect(plan.shot, plan.beat.click, plan.scale, plan.scrollTo, view)
        : undefined;
    const at = placeNote(
      target,
      { w: size.w * k, h: size.h * k },
      bounds,
      view,
      click ? [...avoid, click] : avoid,
      24 * k,
    );
    return { ...at, k };
  });
}
