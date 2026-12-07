import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { ramp } from "../../motion";
import { useTheme } from "../../project";
import type { Rect, Shot } from "../../types";
import {
  basis,
  type Box,
  clamp,
  matrixCss,
  mix,
  type Pose,
  project,
  type Pt,
  unproject,
} from "./iso";

type PlaneProps = {
  readonly pose: Pose;
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly w: number;
  readonly h: number;
  readonly opacity?: number;
  readonly style?: React.CSSProperties;
  readonly children?: React.ReactNode;
};

/** Прямокутник, що лежить у площині сторінки на висоті z. */
export const Plane: React.FC<PlaneProps> = ({
  pose,
  x,
  y,
  z = 0,
  w,
  h,
  opacity,
  style,
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: w,
      height: h,
      transformOrigin: "0 0",
      transform: matrixCss(pose, x, y, z),
      opacity,
      ...style,
    }}
  >
    {children}
  </div>
);

type CropProps = {
  readonly shot: Shot;
  /** Шматок знімка в його CSS-пікселях. */
  readonly src: Rect;
  readonly scale: number;
  readonly style?: React.CSSProperties;
};

export const Crop: React.FC<CropProps> = ({ shot, src, scale, style }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: src.w * scale,
      height: src.h * scale,
      overflow: "hidden",
      ...style,
    }}
  >
    <Img
      src={staticFile(shot.file)}
      style={{
        position: "absolute",
        left: -src.x * scale,
        top: -src.y * scale,
        width: shot.width * scale,
        height: shot.height * scale,
        maxWidth: "none",
      }}
    />
  </div>
);

export const DESIGN = { w: 1920, h: 1080 };

/** Сцени розкладено в кадрі 1920×1080; інший розмір відео масштабує цей кадр цілком. */
export const Stage: React.FC<{ readonly children: React.ReactNode }> = ({
  children,
}) => {
  const { width, height } = useVideoConfig();
  const { colors } = useTheme();
  const k = Math.min(width / DESIGN.w, height / DESIGN.h);
  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: (width - DESIGN.w * k) / 2,
          top: (height - DESIGN.h * k) / 2,
          width: DESIGN.w,
          height: DESIGN.h,
          transformOrigin: "0 0",
          scale: k,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

// Наплив між сценами триває 15 кадрів: стара стопка встигає злетіти до його середини,
// нова опускається після, тож два розкладені стоси ніколи не просвічують один крізь одного.
export const SWAP = { inFrom: 5, inTo: 20, outFrom: 19, outTo: 9 };

type SwapProps = {
  readonly pose: Pose;
  readonly total: number;
  readonly enter?: boolean;
  readonly exit?: boolean;
  readonly children: React.ReactNode;
};

/** Уміст сцени як один шар: опускається на підлогу на вході й злітає з неї на виході. */
export const Swap: React.FC<SwapProps> = ({
  pose,
  total,
  enter = true,
  exit = true,
  children,
}) => {
  const frame = useCurrentFrame();
  const drop = enter ? 1 - ramp(frame, SWAP.inFrom, SWAP.inTo) : 0;
  const away = exit
    ? ramp(
        frame,
        total - SWAP.outFrom,
        total - SWAP.outTo,
        0,
        1,
        Easing.in(Easing.cubic),
      )
    : 0;
  const shown =
    (enter ? ramp(frame, SWAP.inFrom, SWAP.inFrom + 8) : 1) * (1 - away);
  if (shown <= 0) return null;
  return (
    <AbsoluteFill
      style={{
        opacity: shown,
        translate: `0px ${-(drop * 340 + away * 300) * basis(pose).lift}px`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const DUST = Array.from({ length: 46 }, (_, i) => ({
  x: random(`dust-x-${i}`) * DESIGN.w,
  y: random(`dust-y-${i}`) * DESIGN.h,
  r: 1 + random(`dust-r-${i}`) * 2.2,
  speed: 0.12 + random(`dust-s-${i}`) * 0.3,
  phase: random(`dust-p-${i}`) * 6.28,
}));

/** Темна сцена: світло під вежею, лінія підлоги з відблиском і пил у повітрі. */
export const Floor: React.FC<{ readonly pose: Pose }> = ({ pose }) => {
  const frame = useCurrentFrame();
  const { colors } = useTheme();
  const tilt = basis(pose).lift / pose.s;
  const floorY = pose.cy + 330 * tilt;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${colors.page} 0%, ${colors.card} 55%, ${colors.page} 100%)`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 55% at 50% 0%, ${colors.accent}14 0%, transparent 70%), linear-gradient(180deg, rgba(0,0,0,0.25), rgba(0,0,0,0.6))`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: pose.cx - 760,
          top: pose.cy - 150 + 150 * tilt,
          width: 1520,
          height: 520,
          borderRadius: "50%",
          background: `radial-gradient(ellipse at center, ${colors.accent}70 0%, ${colors.accent}26 40%, transparent 70%)`,
          filter: "blur(70px)",
          opacity: 0.3 + 0.7 * tilt,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: floorY,
          width: DESIGN.w,
          height: 240,
          background: `linear-gradient(180deg, ${colors.accent}24, transparent)`,
          maskImage:
            "linear-gradient(90deg, transparent 4%, #000 35%, #000 65%, transparent 96%)",
          opacity: tilt,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: floorY,
          width: DESIGN.w,
          height: 1.5,
          background: `linear-gradient(90deg, transparent 6%, ${colors.ink}66 50%, transparent 94%)`,
          opacity: tilt,
        }}
      />
      {DUST.map((dot, i) => {
        const y =
          (((dot.y - frame * dot.speed) % DESIGN.h) + DESIGN.h) % DESIGN.h;
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: dot.x + 14 * Math.sin(frame / 60 + dot.phase),
              top: y,
              width: dot.r * 2,
              height: dot.r * 2,
              borderRadius: "50%",
              background: i % 4 === 0 ? colors.accent : colors.ink,
              opacity:
                (0.1 + 0.22 * (0.5 + 0.5 * Math.sin(frame / 34 + dot.phase))) *
                Math.sin((Math.PI * y) / DESIGN.h),
            }}
          />
        );
      })}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 85% 80% at 50% 50%, transparent 45%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

type SheenProps = {
  /** 0…1: смуга світла перетинає пластину зліва направо. */
  readonly at: number;
  readonly opacity: number;
  readonly radius?: React.CSSProperties["borderRadius"];
};

/** Скляна пластина: світла верхня грань, м'який внутрішній відблиск і рухома смуга світла. */
export const Sheen: React.FC<SheenProps> = ({ at, opacity, radius }) => {
  const { colors } = useTheme();
  if (opacity <= 0.01) return null;
  const p = mix(-25, 125, clamp(at, 0, 1));

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        borderRadius: radius,
        opacity,
        background: `linear-gradient(105deg, transparent ${p - 16}%, ${colors.ink}36 ${p}%, transparent ${p + 16}%), linear-gradient(180deg, ${colors.ink}1c 0%, transparent 38%)`,
        boxShadow: `inset 0 2px 0 ${colors.ink}b0, inset 0 0 0 1px ${colors.ink}38, inset 0 -1px 0 ${colors.accent}55`,
      }}
    />
  );
};

export const SAFE: Box = { l: 84, t: 84, r: 1836, b: 996 };
export const CARD_WIDTH = 380;

export function cardSize(title: string, text?: string, k = 1) {
  const titleLines = Math.max(1, Math.ceil(title.length / 17));
  const textLines = text ? Math.ceil(text.length / 29) : 0;
  return {
    w: CARD_WIDTH * k,
    h: (44 + titleLines * 28 + (textLines ? 8 + textLines * 27.5 : 0)) * k,
  };
}

const boxAt = (p: Pt, size: { w: number; h: number }): Box => ({
  l: p.x,
  t: p.y,
  r: p.x + size.w,
  b: p.y + size.h,
});

export type Avoid = { pose: Pose; rect: Rect; levels: readonly number[] };

/** Картка в бічному полі кадру: на висоті цілі, але там, де її не перекриває розкладена сторінка. */
export function placeGutter(
  side: "left" | "right",
  size: { w: number; h: number },
  wantY: number,
  avoid: readonly Avoid[],
): Pt {
  const x = side === "right" ? SAFE.r - size.w : SAFE.l;
  let best = clamp(wantY - size.h / 2, SAFE.t, SAFE.b - size.h);
  let bestScore = Infinity;
  for (let y = SAFE.t; y <= SAFE.b - size.h; y += 12) {
    let hits = 0;
    for (const { pose, rect, levels } of avoid)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          for (const level of levels) {
            const p = unproject(
              pose,
              x + (size.w * i) / 3,
              y + (size.h * j) / 2,
              level,
            );
            if (
              p.x > rect.x - 40 &&
              p.x < rect.x + rect.w + 40 &&
              p.y > rect.y - 40 &&
              p.y < rect.y + rect.h + 40
            )
              hits++;
          }
    const score = hits * 300 + Math.abs(y + size.h / 2 - wantY);
    if (score < bestScore) {
      bestScore = score;
      best = y;
    }
  }
  return { x, y: best };
}

type GlassCardProps = {
  readonly at: Pt;
  readonly title: string;
  readonly text?: string;
  readonly progress: number;
  readonly opacity: number;
  readonly k?: number;
  /** Картка лежить поверх сторінки: скло густіше, щоб текст не губився на інтерфейсі. */
  readonly dense?: boolean;
};

/** Картка скляної виноски — той самий вигляд, що в GlassCallout, але місце задає шаблон. */
export const GlassCard: React.FC<GlassCardProps> = ({
  at,
  title,
  text,
  progress,
  opacity,
  k = 1,
  dense = false,
}) => {
  const { colors, fonts } = useTheme();
  if (opacity <= 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: at.x,
        top: at.y,
        width: CARD_WIDTH,
        transformOrigin: "0 0",
        opacity: opacity * progress,
        scale: k * (0.94 + 0.06 * progress),
        translate: `0px ${(1 - progress) * 14}px`,
        padding: "20px 24px 22px",
        borderRadius: 22,
        background: `linear-gradient(145deg, ${colors.ink}1f, ${colors.ink}0a), ${colors.card}${dense ? "eb" : "b8"}`,
        backdropFilter: "blur(26px) saturate(1.4)",
        boxShadow: `inset 0 0 0 1px ${colors.ink}2e, inset 0 1px 0 ${colors.ink}40, 0 30px 70px -20px rgba(0,0,0,0.75)`,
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
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: colors.ink,
          }}
        >
          {title}
        </span>
      </div>
      {text ? (
        <span
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 21,
            lineHeight: 1.3,
            color: `${colors.ink}c7`,
          }}
        >
          {text}
        </span>
      ) : null}
    </div>
  );
};

type ConnectorProps = {
  readonly from: Pt;
  readonly card: Box;
  readonly progress: number;
  readonly opacity: number;
};

/** Тонка лінія від піднятого шару до картки. */
export const Connector: React.FC<ConnectorProps> = ({
  from,
  card,
  progress,
  opacity,
}) => {
  const { colors } = useTheme();
  if (opacity <= 0 || progress <= 0) return null;
  const to = {
    x: clamp(from.x, card.l, card.r),
    y: clamp(from.y, card.t, card.b),
  };
  const end = {
    x: mix(from.x, to.x, progress),
    y: mix(from.y, to.y, progress),
  };

  return (
    <svg
      viewBox="0 0 1920 1080"
      style={{ position: "absolute", inset: 0, opacity, overflow: "visible" }}
    >
      <line
        x1={from.x}
        y1={from.y}
        x2={end.x}
        y2={end.y}
        stroke={colors.accent}
        strokeWidth={2}
      />
      <circle cx={from.x} cy={from.y} r={9} fill={`${colors.accent}33`} />
      <circle cx={from.x} cy={from.y} r={4} fill={colors.accent} />
    </svg>
  );
};

type CalloutProps = {
  readonly pose: Pose;
  /** Ціль у координатах площини та її поточна висота. */
  readonly rect: Rect;
  readonly z: number;
  readonly at: Pt;
  readonly title: string;
  readonly text?: string;
  readonly from: number;
  readonly until: number;
  readonly k?: number;
  readonly dense?: boolean;
};

export const Callout: React.FC<CalloutProps> = ({
  pose,
  rect,
  z,
  at,
  title,
  text,
  from,
  until,
  k = 1,
  dense = false,
}) => {
  const frame = useCurrentFrame();
  const exit = 1 - ramp(frame, until, until + 7);
  if (frame < from || exit <= 0) return null;
  const size = cardSize(title, text, k);
  const box = boxAt(at, size);
  const center = unproject(pose, at.x + size.w / 2, at.y + size.h / 2, z);
  const anchor = project(
    pose,
    clamp(center.x, rect.x - 12, rect.x + rect.w + 12),
    clamp(center.y, rect.y - 12, rect.y + rect.h + 12),
    z,
  );

  return (
    <>
      <Connector
        from={anchor}
        card={box}
        progress={ramp(frame, from + 4, from + 14)}
        opacity={exit}
      />
      <GlassCard
        at={at}
        title={title}
        text={text}
        progress={ramp(frame, from, from + 10)}
        opacity={exit}
        k={k}
        dense={dense}
      />
    </>
  );
};

type FloorCaptionProps = {
  readonly pose: Pose;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  /** 0 — рядок під сторінкою, 1 — великий напис на підлозі. */
  readonly grow: number;
  readonly index: string;
  readonly title: string;
  readonly text: string;
  readonly spec?: string;
  readonly opacity?: number;
  readonly from?: number;
};

/** Підпис сцени, «надрукований» на кресленні під сторінкою. */
export const FloorCaption: React.FC<FloorCaptionProps> = ({
  pose,
  x,
  y,
  width,
  grow,
  index,
  title,
  text,
  spec,
  opacity = 1,
  from = 4,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const line = (order: number) => {
    const progress = ramp(frame, from + order * 5, from + 16 + order * 5);
    return { opacity: progress, translate: `${(1 - progress) * -30}px 0px` };
  };

  return (
    <Plane pose={pose} x={x} y={y} w={width} h={48} opacity={opacity}>
      <div
        style={{
          width,
          height: 48,
          display: "flex",
          alignItems: "center",
          gap: 18,
          whiteSpace: "nowrap",
          transformOrigin: "0 0",
          scale: 1 + 0.45 * grow,
        }}
      >
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 24,
            color: colors.accent,
            ...line(0),
          }}
        >
          {index}
        </span>
        <span
          style={{
            width: 56,
            height: 2,
            background: colors.accent,
            transformOrigin: "0 50%",
            scale: `${ramp(frame, from + 2, from + 20)} 1`,
          }}
        />
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 30,
            letterSpacing: "-0.03em",
            color: colors.ink,
            ...line(1),
          }}
        >
          {title}
        </span>
        <span
          style={{
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 25,
            color: colors.muted,
            ...line(2),
          }}
        >
          {text}
        </span>
        {spec ? (
          <span
            style={{
              fontFamily: fonts.text,
              fontWeight: 500,
              fontSize: 19,
              letterSpacing: "0.06em",
              color: `${colors.accent}b0`,
              fontVariantNumeric: "tabular-nums",
              opacity: (1 - grow) * ramp(frame, from + 14, from + 28),
            }}
          >
            {spec}
          </span>
        ) : null}
      </div>
    </Plane>
  );
};

type FloorNumeralProps = {
  readonly pose: Pose;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly opacity: number;
  readonly children: string;
};

/** Великий контурний номер розділу на підлозі. */
export const FloorNumeral: React.FC<FloorNumeralProps> = ({
  pose,
  x,
  y,
  size,
  opacity,
  children,
}) => {
  const { colors, fonts } = useTheme();
  if (opacity <= 0.01) return null;

  return (
    <Plane pose={pose} x={x} y={y} w={size * 2} h={size} opacity={opacity}>
      <span
        style={{
          display: "block",
          fontFamily: fonts.head,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1,
          letterSpacing: "-0.05em",
          whiteSpace: "nowrap",
          color: `${colors.accent}14`,
          WebkitTextStroke: `3px ${colors.accent}`,
        }}
      >
        {children}
      </span>
    </Plane>
  );
};

type TagProps = {
  readonly at: Pt;
  readonly opacity: number;
  readonly children: string;
};

/** Позначка висоти шару: скляна пігулка біля його лівого кута. */
export const Tag: React.FC<TagProps> = ({ at, opacity, children }) => {
  const { colors, fonts } = useTheme();
  if (opacity <= 0.01) return null;

  return (
    <span
      style={{
        position: "absolute",
        left: clamp(at.x - 18, 176, 1836),
        top: clamp(at.y, 96, 984),
        translate: "-100% -50%",
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 13px 6px 10px",
        borderRadius: 999,
        background: `linear-gradient(145deg, ${colors.ink}26, ${colors.ink}0a), ${colors.card}99`,
        backdropFilter: "blur(14px) saturate(1.4)",
        boxShadow: `inset 0 0 0 1px ${colors.ink}30, inset 0 1px 0 ${colors.ink}55, 0 10px 24px -10px rgba(0,0,0,0.7)`,
        fontFamily: fonts.text,
        fontWeight: 600,
        fontSize: 15,
        letterSpacing: "0.08em",
        color: colors.ink,
        whiteSpace: "nowrap",
        opacity,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: colors.accent,
          boxShadow: `0 0 10px ${colors.accent}`,
        }}
      />
      {children}
    </span>
  );
};
