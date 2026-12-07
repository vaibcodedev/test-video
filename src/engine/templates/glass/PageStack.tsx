import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";

import { Cursor, type CursorPoint } from "../../components/Cursor";
import { Sfx } from "../../components/Sfx";
import { ShotView } from "../../components/ShotView";
import { CLAMP, EASE_IN_OUT, ramp } from "../../motion";
import { useTheme } from "../../project";
import type { Rect, Shot } from "../../types";
import { corners, mix, type Pose, project, type Pt, unproject } from "./iso";
import { Crop, Plane, Sheen, Tag } from "./parts";
import {
  type BeatPlan,
  calloutRect,
  currentPlan,
  type OverlayPlan,
  pageTarget,
  RISE,
  type View,
  viewRect,
} from "./plan";

export type Lift = {
  body: number;
  header: number;
  target: number;
  overlay: number;
};

type PageStackProps = {
  readonly pose: Pose;
  readonly plans: readonly BeatPlan[];
  readonly view: View;
  /** Лівий верхній кут вікна сторінки в площині. */
  readonly ox: number;
  readonly oy: number;
  readonly z0?: number;
  /** 0 — шари складені, 1 — розкладені по висоті. */
  readonly explode: number;
  readonly lift: Lift;
  readonly radiusTop: number;
  readonly radiusBottom: number;
  /** Наскільки панелі в розкладеному вигляді виїжджають убік зі свого місця. */
  readonly overlayShift?: number;
  readonly opacity?: number;
  readonly tags?: number;
};

export const scrollAt = (plan: BeatPlan, frame: number) =>
  ramp(
    frame,
    plan.start + 2,
    plan.start + Math.max(plan.scrollEnd, 3),
    plan.scrollFrom,
    plan.scrollTo,
    EASE_IN_OUT,
  ) +
  ramp(
    frame,
    plan.start + plan.scrollEnd,
    plan.end,
    0,
    plan.rest - plan.scrollTo,
    EASE_IN_OUT,
  );

export const calloutAmount = (plan: BeatPlan, frame: number) =>
  plan.calloutOn
    ? ramp(frame, plan.calloutIn, plan.calloutIn + 10) *
      (1 - ramp(frame, plan.calloutOut, plan.calloutOut + 10))
    : 0;

function overlayAmount(plan: BeatPlan, frame: number): number {
  const overlay = plan.overlay;
  if (!overlay || frame < plan.start) return 0;
  const enter = overlay.keepIn
    ? 1
    : ramp(frame, plan.start + 2, plan.start + 20);
  const leave =
    overlay.keepOut || plan.last ? 0 : ramp(frame, plan.end, plan.end + 10);
  return enter * (1 - leave);
}

function cursorTrack(plans: readonly BeatPlan[], view: View) {
  const points: CursorPoint[] = [];
  const clicks: {
    frame: number;
    lead: number;
    at: Pt;
    rect: Rect;
    inHeader: boolean;
  }[] = [];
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
    const header = viewRect(
      plan.shot,
      "header",
      plan.scale,
      plan.scrollTo,
      view,
    );
    const lead = Math.min(21, plan.clickAt - plan.start - 1);
    points.push(
      { frame: plan.clickAt - lead, ...pos },
      { frame: plan.clickAt - 2, ...at },
    );
    clicks.push({
      frame: plan.clickAt,
      lead,
      at,
      rect,
      inHeader: !!header && at.y >= header.y && at.y <= header.y + header.h,
    });
    pos = at;
  }
  return { points, clicks };
}

const cornerRadius = (rect: Rect, view: View, top: number, bottom: number) => {
  const l = rect.x < 2;
  const r = rect.x + rect.w > view.w - 2;
  const t = rect.y < 2;
  const b = rect.y + rect.h > view.h - 2;
  return `${t && l ? top : 0}px ${t && r ? top : 0}px ${b && r ? bottom : 0}px ${b && l ? bottom : 0}px`;
};

const slideOffset = (overlay: OverlayPlan, view: View, hidden: number): Pt => {
  const { rect, spec } = overlay;
  switch (spec.from) {
    case "right":
      return { x: hidden * (view.w - rect.x), y: 0 };
    case "left":
      return { x: -hidden * (rect.x + rect.w), y: 0 };
    case "bottom":
      return { x: 0, y: hidden * (view.h - rect.y) };
    case "top":
      return { x: 0, y: -hidden * (rect.y + rect.h) };
  }
};

type Raised = { rect: Rect; z: number; amount: number; label: number };

/** Сторінка, розібрана на шари: тіло, липка шапка, вирізаний елемент, панелі та курсор. */
export const PageStack: React.FC<PageStackProps> = ({
  pose,
  plans,
  view,
  ox,
  oy,
  z0 = 0,
  explode,
  lift,
  radiusTop,
  radiusBottom,
  overlayShift = 0,
  opacity = 1,
  tags = 0,
}) => {
  const frame = useCurrentFrame();
  const { colors } = useTheme();
  const plan = currentPlan(plans, frame);
  if (!plan) return null;

  const shot = plan.shot;
  const prev = plan.prev;
  const scroll = scrollAt(plan, frame);
  const swap =
    plan.changed && !plan.byClick
      ? ramp(frame, plan.start + 1, plan.start + 15, 0, 1, EASE_IN_OUT)
      : 1;
  const fade =
    plan.changed && plan.byClick
      ? interpolate(frame, [plan.start, plan.start + 11], [0, 1], CLAMP)
      : 1;
  const blend = Math.min(swap, fade);
  const spread = Math.min(explode, 1);

  const { points, clicks } = cursorTrack(plans, view);
  // Нова сторінка після кліку розходиться колом від місця натискання, а не просвічує крізь стару.
  const origin = clicks.filter((click) => click.frame === prev?.clickAt)[0]
    ?.at ?? { x: view.w / 2, y: view.h / 2 };
  const reveal = (dy: number) =>
    fade < 1
      ? `circle(${Math.pow(fade, 1.6) * Math.hypot(view.w, view.h)}px at ${origin.x}px ${origin.y - dy}px)`
      : undefined;
  const press = (inHeader: boolean) =>
    Math.max(
      0,
      ...clicks
        .filter((click) => click.inHeader === inHeader)
        .map((click) =>
          interpolate(
            frame,
            [click.frame - 1, click.frame + 2, click.frame + 10],
            [0, 1, 0],
            CLAMP,
          ),
        ),
    );
  const pressed = clicks.filter(
    (click) => frame >= click.frame - 1 && frame <= click.frame + 12,
  );
  const cursorOpacity = Math.max(
    0,
    ...clicks.map(
      (click) =>
        ramp(
          frame,
          click.frame - click.lead - 3,
          click.frame - click.lead + 3,
        ) *
        (1 - ramp(frame, click.frame + 10, click.frame + 18)),
    ),
  );

  const float = (order: number) =>
    7 * Math.sin(frame / 27 + order * 1.4) * spread;
  // Смуга світла йде пластинами, поки вони розходяться, а далі зрідка повертається сама — відлік від моменту розкриття, щоб не було стрибка.
  const held = Math.max(0, frame - (plan.explodeUp ?? plan.start) - RISE);
  const sheenAt = spread < 1 ? spread : (held % 150) / 70;
  const sheen = Math.min(1, spread * 3);
  const zBody = z0 + lift.body * explode - press(false) * 30;
  const zHeader = z0 + lift.header * explode + float(1) - press(true) * 30;
  const bodyRadius = `${radiusTop}px ${radiusTop}px ${radiusBottom}px ${radiusBottom}px`;

  const header = (source: Shot | undefined, at: number, scale: number) => {
    const src: Rect | undefined = source?.hotspots.header;
    const rect = source && viewRect(source, "header", scale, at, view);
    return source && src && rect ? { source, src, rect, scale } : undefined;
  };
  const headerNow = header(shot, scroll, plan.scale);
  const headerBefore =
    blend < 1 && prev ? header(prev.shot, prev.rest, prev.scale) : undefined;
  // Під час зміни сторінки стара шапка лишається на ще не закритій частині, нова йде разом зі шторкою.
  const heads = [
    ...(headerBefore
      ? [
          {
            ...headerBefore,
            alpha: 1,
            clip: swap < 1 ? `inset(0 0 0 ${swap * 100}%)` : undefined,
          },
        ]
      : []),
    ...(headerNow
      ? [
          {
            ...headerNow,
            alpha: 1,
            clip:
              swap < 1
                ? `inset(0 ${(1 - swap) * 100}% 0 0)`
                : reveal(headerNow.rect.y),
          },
        ]
      : []),
  ];
  const bar: Rect | undefined = shot?.hotspots.bottomBar;

  const callout = calloutAmount(plan, frame);
  const target = plan.beat.callout?.target;
  const aim = callout > 0 ? pageTarget(plan, view, scroll) : undefined;
  const cut = aim?.wide;
  const ring = aim
    ? {
        x: mix(aim.tight.x, aim.wide.x, spread),
        y: mix(aim.tight.y, aim.wide.y, spread),
        w: mix(aim.tight.w, aim.wide.w, spread),
        h: mix(aim.tight.h, aim.wide.h, spread),
      }
    : undefined;
  const targetSrc: Rect | undefined =
    shot && target ? shot.hotspots[target] : undefined;
  const zTarget = zBody + (lift.target * explode + float(2)) * callout;

  const overlays = plans
    .map((item) => ({ item, amount: overlayAmount(item, frame) }))
    .filter(({ item, amount }) => amount > 0 && !!item.overlay);
  const scrim = Math.max(0, ...overlays.map(({ amount }) => amount));
  const zOverlay = z0 + lift.overlay * explode + float(3);
  const panelFrame =
    plan.calloutOn === "overlay" && callout > 0
      ? calloutRect(plan, view)
      : undefined;

  const raised: Raised[] = [];
  if (headerNow)
    raised.push({
      rect: headerNow.rect,
      z: zHeader,
      amount: spread,
      label: lift.header,
    });
  if (cut)
    raised.push({
      rect: cut,
      z: zTarget,
      amount: spread * callout,
      label: lift.target,
    });
  for (const { item, amount } of overlays)
    if (item.overlay)
      raised.push({
        rect: item.overlay.rect,
        z: zOverlay,
        amount: spread * amount,
        label: lift.overlay,
      });
  const lifted = raised.filter((layer) => layer.amount > 0.02);

  const tagPoints: Pt[] = [];
  for (const layer of lifted) {
    let at = corners(
      pose,
      {
        x: ox + layer.rect.x,
        y: oy + layer.rect.y,
        w: layer.rect.w,
        h: layer.rect.h,
      },
      layer.z,
    ).reduce((a, b) => (b.x < a.x ? b : a));
    // Позначка шару, що лежить посеред сторінки, з'їжджає до її лівого краю, а не стоїть на інтерфейсі.
    const under = unproject(pose, at.x - 30, at.y, zBody);
    if (
      under.x > ox &&
      under.x < ox + view.w &&
      under.y > oy &&
      under.y < oy + view.h
    )
      at = project(pose, ox, oy + layer.rect.y, layer.z);
    const taken = (point: Pt) =>
      tagPoints.some(
        (other) =>
          Math.abs(other.y - point.y) < 24 && Math.abs(other.x - point.x) < 120,
      );
    while (taken(at)) at = { x: at.x, y: at.y - 26 };
    tagPoints.push(at);
  }

  const page = (source: Shot, at: number, scale: number, clip?: string) => (
    <ShotView
      shot={source}
      width={source.width * scale}
      height={view.h}
      scroll={at}
      pinTop={null}
      pinBottom={null}
      style={{ clipPath: clip }}
    />
  );
  const flash = (inHeader: boolean, dy: number) =>
    pressed
      .filter((click) => click.inHeader === inHeader)
      .map((click) => (
        <div
          key={click.frame}
          style={{
            position: "absolute",
            left: click.rect.x - 4,
            top: click.rect.y - dy - 4,
            width: click.rect.w + 8,
            height: click.rect.h + 8,
            borderRadius: 14,
            background: `${colors.accent}40`,
            boxShadow: `0 0 0 2px ${colors.accent}`,
            opacity: 1 - ramp(frame, click.frame, click.frame + 12),
          }}
        />
      ));
  const pressStyle = (inHeader: boolean, dy: number): React.CSSProperties => {
    const click = pressed.filter((item) => item.inHeader === inHeader)[0];
    return click
      ? {
          transformOrigin: `${click.at.x}px ${click.at.y - dy}px`,
          scale: 1 - 0.024 * press(inHeader),
        }
      : {};
  };

  return (
    <>
      <Plane
        pose={pose}
        x={ox}
        y={oy}
        z={zBody}
        w={view.w}
        h={view.h}
        opacity={opacity}
        style={{
          overflow: "hidden",
          borderRadius: bodyRadius,
          background: colors.page,
          boxShadow:
            spread > 0.02
              ? `0 ${40 * spread}px ${90 * spread}px rgba(0,0,0,${0.55 * spread}), 0 0 ${70 * spread}px ${colors.accent}30`
              : undefined,
        }}
      >
        <div
          style={{ position: "absolute", inset: 0, ...pressStyle(false, 0) }}
        >
          {blend < 1 && prev?.shot
            ? page(
                prev.shot,
                plan.byClick && plan.scrollFrom === prev.rest
                  ? scroll
                  : prev.rest,
                prev.scale,
              )
            : null}
          {shot ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                clipPath:
                  swap < 1 ? `inset(0 ${(1 - swap) * 100}% 0 0)` : undefined,
              }}
            >
              {page(shot, scroll, plan.scale, reveal(0))}
            </div>
          ) : null}
          {swap > 0 && swap < 1 ? (
            <div
              style={{
                position: "absolute",
                left: swap * view.w - 3,
                top: 0,
                width: 3,
                height: view.h,
                background: colors.accent,
                boxShadow: `0 0 34px 8px ${colors.accent}88`,
              }}
            />
          ) : null}
          {flash(false, 0)}
        </div>
        {bar && shot ? (
          <Crop
            shot={shot}
            src={bar}
            scale={plan.scale}
            style={{ top: view.h - bar.h * plan.scale, opacity: blend }}
          />
        ) : null}
        {headerNow && spread > 0.02 ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: headerNow.rect.y,
              width: view.w,
              height: headerNow.rect.h,
              background: `rgba(0,0,0,${0.72 * spread})`,
              boxShadow: `inset 0 0 0 1.5px ${colors.accent}55`,
              opacity: Math.min(1, spread * 3),
            }}
          />
        ) : null}
        {cut ? (
          <>
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `rgba(0,0,0,${0.22 * callout * spread})`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: cut.x,
                top: cut.y,
                width: cut.w,
                height: cut.h,
                borderRadius: 14,
                background: `rgba(0,0,0,${0.42 * callout * spread})`,
                boxShadow: `inset 0 0 0 1.5px ${colors.accent}66`,
                opacity: spread,
              }}
            />
          </>
        ) : null}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `rgba(0,0,0,${0.58 * scrim * (1 - 0.45 * spread)})`,
          }}
        />
        <Sheen at={sheenAt} opacity={sheen} radius={bodyRadius} />
      </Plane>

      {lifted.map((layer, index) => (
        <Plane
          key={index}
          pose={pose}
          x={ox + layer.rect.x}
          y={oy + layer.rect.y}
          z={zBody}
          w={layer.rect.w}
          h={layer.rect.h}
          opacity={opacity * layer.amount * 0.6}
          style={{
            background: "rgba(0,0,0,0.7)",
            filter: "blur(26px)",
            borderRadius: 20,
          }}
        />
      ))}
      {lifted.map((layer, index) => (
        <Plane
          key={`frost-${index}`}
          pose={pose}
          x={ox + layer.rect.x}
          y={oy + layer.rect.y}
          z={mix(zBody, layer.z, 0.5)}
          w={layer.rect.w}
          h={layer.rect.h}
          opacity={opacity * layer.amount * 0.55}
          style={{
            background: `linear-gradient(180deg, ${colors.ink}14, ${colors.accent}1a)`,
            boxShadow: `inset 0 0 0 1px ${colors.ink}2b`,
            filter: "blur(3px)",
            borderRadius: 16,
          }}
        />
      ))}
      <svg
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        {lifted.map((layer, index) => {
          const rect = {
            x: ox + layer.rect.x,
            y: oy + layer.rect.y,
            w: layer.rect.w,
            h: layer.rect.h,
          };
          const top = corners(pose, rect, layer.z);
          const base = corners(pose, rect, zBody);
          return top.map((from, corner) => {
            const to = base[corner] ?? from;
            return (
              <line
                key={`${index}-${corner}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={colors.ink}
                strokeWidth={1}
                opacity={opacity * layer.amount * 0.28}
              />
            );
          });
        })}
      </svg>

      {heads.map((head, index) => (
        <Plane
          key={index}
          pose={pose}
          x={ox}
          y={oy + head.rect.y}
          z={zHeader}
          w={view.w}
          h={head.rect.h}
          opacity={opacity * head.alpha}
          style={{
            overflow: "hidden",
            clipPath: head.clip,
            borderRadius: `${Math.max(radiusTop - head.rect.y, 0)}px ${Math.max(radiusTop - head.rect.y, 0)}px 0 0`,
            boxShadow:
              spread > 0.02
                ? `0 ${24 * spread}px ${50 * spread}px rgba(0,0,0,${0.4 * spread}), 0 0 ${40 * spread}px ${colors.accent}33`
                : undefined,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              ...pressStyle(true, head.rect.y),
            }}
          >
            <Crop shot={head.source} src={head.src} scale={head.scale} />
            {flash(true, head.rect.y)}
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `rgba(0,0,0,${0.58 * scrim * (1 - 0.45 * spread)})`,
            }}
          />
          <Sheen at={sheenAt * 1.15 - 0.1} opacity={sheen} />
        </Plane>
      ))}

      {aim && cut && ring && shot && targetSrc ? (
        <Plane
          pose={pose}
          x={ox + cut.x}
          y={oy + cut.y}
          z={zTarget}
          w={cut.w}
          h={cut.h}
          opacity={opacity}
        >
          <Crop
            shot={shot}
            src={{
              x: targetSrc.x + (cut.x - aim.full.x) / plan.scale,
              y: targetSrc.y + (cut.y - aim.full.y) / plan.scale,
              w: cut.w / plan.scale,
              h: cut.h / plan.scale,
            }}
            scale={plan.scale}
            style={{
              borderRadius: 14 * spread,
              opacity: Math.min(1, spread * 4),
            }}
          />
          <Sheen
            at={sheenAt * 1.3 - 0.2}
            opacity={sheen * callout}
            radius={14}
          />
          <div
            style={{
              position: "absolute",
              left: ring.x - cut.x - 10,
              top: ring.y - cut.y - 10,
              width: ring.w + 20,
              height: ring.h + 20,
              borderRadius: 18,
              border: `2px solid ${colors.accent}`,
              boxShadow: `0 0 0 6px ${colors.accent}22, 0 0 44px ${colors.accent}66`,
              opacity: callout * (aim.big ? Math.min(1, spread * 3) : 1),
              scale:
                1.08 - 0.08 * ramp(frame, plan.calloutIn, plan.calloutIn + 14),
            }}
          />
        </Plane>
      ) : null}

      {overlays.map(({ item, amount }) => {
        const overlay = item.overlay;
        if (!overlay) return null;
        const hidden = slideOffset(overlay, view, 1 - amount);
        const out = slideOffset(overlay, view, 1);
        const push = overlayShift * spread * 0.28;
        return (
          <Plane
            key={item.start}
            pose={pose}
            x={ox}
            y={oy}
            z={zOverlay}
            w={view.w}
            h={view.h}
            opacity={opacity}
            style={{
              overflow: amount < 1 ? "hidden" : "visible",
              borderRadius: bodyRadius,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: overlay.rect.x + hidden.x + out.x * push,
                top: overlay.rect.y + hidden.y + out.y * push,
                width: overlay.rect.w,
                height: overlay.rect.h,
              }}
            >
              <Crop
                shot={overlay.shot}
                src={overlay.src}
                scale={overlay.scale}
                style={{
                  borderRadius: cornerRadius(
                    overlay.rect,
                    view,
                    radiusTop,
                    radiusBottom,
                  ),
                  boxShadow: `0 0 0 1px ${colors.line}, 0 30px 70px rgba(0,0,0,0.55), 0 0 50px ${colors.accent}26`,
                }}
              />
              <Sheen
                at={sheenAt * 1.45 - 0.3}
                opacity={sheen}
                radius={cornerRadius(
                  overlay.rect,
                  view,
                  radiusTop,
                  radiusBottom,
                )}
              />
              {panelFrame && item === plan ? (
                <div
                  style={{
                    position: "absolute",
                    left: panelFrame.x - overlay.rect.x - 8,
                    top: panelFrame.y - overlay.rect.y - 8,
                    width: panelFrame.w + 16,
                    height: panelFrame.h + 16,
                    borderRadius: 18,
                    border: `2px solid ${colors.accent}`,
                    boxShadow: `0 0 0 6px ${colors.accent}22, 0 0 44px ${colors.accent}66`,
                    opacity: callout,
                  }}
                />
              ) : null}
            </div>
          </Plane>
        );
      })}

      {points.length > 0 && cursorOpacity > 0 ? (
        <Plane
          pose={pose}
          x={ox}
          y={oy}
          z={z0 + (lift.overlay + 30) * explode}
          w={view.w}
          h={view.h}
          opacity={opacity * cursorOpacity}
        >
          <Cursor points={points} clicks={clicks.map((click) => click.frame)} />
        </Plane>
      ) : null}

      {tags > 0
        ? lifted.map((layer, index) => (
            <Tag
              key={index}
              at={tagPoints[index] ?? { x: 0, y: 0 }}
              opacity={opacity * tags * ramp(layer.amount, 0.5, 1)}
            >
              {`z+${layer.label}`}
            </Tag>
          ))
        : null}

      {clicks.map((click) => (
        <Sfx
          key={click.frame}
          name="mouse-click"
          at={click.frame}
          volume={0.5}
        />
      ))}
    </>
  );
};
