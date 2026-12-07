import type React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

import { ramp } from "../../motion";
import { useTheme } from "../../project";
import type { Theme } from "../../types";
import {
  alpha,
  type Cam,
  clamp,
  fract,
  mix,
  rnd,
  smooth,
  TAU,
  type Vec,
  view,
} from "./space";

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

type AtmosphereProps = {
  /** Центр світлової плями у відсотках кадру. */
  readonly x?: number;
  readonly y?: number;
  readonly strength?: number;
};

export const Atmosphere: React.FC<AtmosphereProps> = ({
  x = 50,
  y = 50,
  strength = 1,
}) => {
  const { colors } = useTheme();
  return (
    <AbsoluteFill
      style={{
        background: [
          `radial-gradient(ellipse 46% 52% at ${x}% ${y}%, ${colors.accent}${alpha(0.2 * strength)} 0%, transparent 70%)`,
          `radial-gradient(ellipse 85% 85% at 50% 50%, transparent 45%, rgba(0,0,0,0.5) 100%)`,
        ].join(","),
      }}
    />
  );
};

const COUNT = 60;
const ORIGIN: Vec = { x: 0, y: 0, z: 0 };

const NODES: Vec[] = Array.from({ length: COUNT }, (_, index) => ({
  x: (rnd(index, 1) - 0.5) * 3600,
  y: (rnd(index, 2) - 0.5) * 2000,
  z: rnd(index, 3) * 1900 - 250,
}));

const EDGES: (readonly [number, number])[] = (() => {
  const seen: Record<string, true> = {};
  const edges: (readonly [number, number])[] = [];
  NODES.forEach((node, index) => {
    NODES.map((other, at) => ({
      at,
      distance:
        (other.x - node.x) ** 2 +
        (other.y - node.y) ** 2 +
        (other.z - node.z) ** 2,
    }))
      .filter((item) => item.at !== index)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 2)
      .forEach(({ at }) => {
        const key = `${Math.min(index, at)}-${Math.max(index, at)}`;
        if (seen[key]) return;
        seen[key] = true;
        edges.push([Math.min(index, at), Math.max(index, at)]);
      });
  });
  return edges;
})();

type NetworkProps = {
  readonly cam: Cam;
  /** Фаза в радіанах: мерехтіння вузлів і біг сигналів по лініях. */
  readonly time: number;
  /** 0…1: вузли стягуються в точку `target`. */
  readonly gather?: number;
  /** Частка вузлів, що стягуються; решта лишається тлом. */
  readonly share?: number;
  readonly target?: Vec;
  readonly opacity?: number;
  readonly width?: number;
  readonly height?: number;
};

/** Мережа вузлів у просторі: точки, зв'язки між сусідами й вогники сигналів на зв'язках. */
export const Network: React.FC<NetworkProps> = ({
  cam,
  time,
  gather = 0,
  share = 1,
  target = ORIGIN,
  opacity = 1,
  width = DESIGN.w,
  height = DESIGN.h,
}) => {
  const { colors } = useTheme();
  if (opacity <= 0) return null;

  const points = NODES.map((node, index) => {
    const pulled =
      rnd(index, 6) < share
        ? smooth(clamp(gather * 1.6 - rnd(index, 4) * 0.6))
        : 0;
    const seen = view(cam, {
      x: mix(node.x, target.x, pulled),
      y: mix(node.y + 16 * Math.sin(time + index * 1.7), target.y, pulled),
      z: mix(node.z, target.z, pulled),
    });
    return {
      ...seen,
      pulled,
      twinkle: 0.5 + 0.5 * Math.sin(time * 2 + index * 2.4),
    };
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", left: 0, top: 0, width, height, opacity }}
    >
      {EDGES.map(([from, to], index) => {
        const a = points[from];
        const b = points[to];
        if (!a || !b || a.k === 0 || b.k === 0) return null;
        const fade = (1 - Math.max(a.pulled, b.pulled)) * Math.min(a.k, b.k, 1);
        if (fade <= 0.02) return null;
        const along = fract((time / TAU) * (1 + (index % 2)) + rnd(index, 7));
        return (
          <g key={index}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={colors.accent}
              strokeWidth={1.5}
              opacity={0.3 * fade}
            />
            {index % 3 === 0 ? (
              <circle
                cx={mix(a.x, b.x, along)}
                cy={mix(a.y, b.y, along)}
                r={3.5}
                fill={colors.accent}
                opacity={fade * Math.sin(Math.PI * along)}
              />
            ) : null}
          </g>
        );
      })}
      {points.map((point, index) =>
        point.k === 0 ? null : (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={(2.5 + 3.5 * rnd(index, 5)) * point.k}
            fill={index % 4 === 0 ? colors.accent : colors.ink}
            opacity={
              clamp(point.k - 0.2) *
              (0.3 + 0.7 * point.twinkle) *
              (1 - point.pulled * point.pulled)
            }
          />
        ),
      )}
    </svg>
  );
};

type RingProps = {
  readonly cx: number;
  readonly cy: number;
  /** 0…1: кільце розходиться від центру й гасне. */
  readonly progress: number;
  readonly radius: number;
  readonly strength?: number;
};

export const Ring: React.FC<RingProps> = ({
  cx,
  cy,
  progress,
  radius,
  strength = 1,
}) => {
  const { colors } = useTheme();
  if (progress <= 0 || progress >= 1) return null;
  const size = 2 * radius * (0.12 + 0.88 * progress);
  return (
    <div
      style={{
        position: "absolute",
        left: cx - size / 2,
        top: cy - size / 2,
        width: size,
        height: size,
        borderRadius: "50%",
        border: `2px solid ${colors.accent}`,
        boxShadow: `0 0 40px ${colors.accent}66, inset 0 0 40px ${colors.accent}33`,
        opacity: (1 - progress) ** 1.5 * 0.8 * strength,
      }}
    />
  );
};

export const glass = (
  colors: Theme["colors"],
  lit = 0,
): React.CSSProperties => ({
  background: `linear-gradient(150deg, ${colors.ink}1c, ${colors.ink}05 60%), ${colors.card}f0`,
  boxShadow: [
    `inset 0 0 0 1.5px ${colors.accent}${alpha(0.16 + 0.74 * lit)}`,
    `inset 0 1px 0 ${colors.ink}3d`,
    `0 40px 90px -30px rgba(0,0,0,0.8)`,
    `0 0 ${90 * lit}px ${colors.accent}${alpha(0.42 * lit)}`,
  ].join(","),
});

type HeadingProps = {
  readonly index: string;
  readonly title: string;
  readonly text?: string;
  readonly from?: number;
};

const useLine = (from: number) => {
  const frame = useCurrentFrame();
  return (order: number, axis: "x" | "y" = "y") => {
    const progress = ramp(frame, from + order * 6, from + order * 6 + 18);
    const shift = (1 - progress) * 40;
    return {
      opacity: progress,
      translate: axis === "y" ? `0px ${shift}px` : `${-shift}px 0px`,
    };
  };
};

const IndexMark: React.FC<{
  readonly index: string;
  readonly from: number;
}> = ({ index, from }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <span
        style={{
          fontFamily: fonts.head,
          fontWeight: 600,
          fontSize: 32,
          color: colors.accent,
          opacity: ramp(frame, from, from + 12),
        }}
      >
        {index}
      </span>
      <span
        style={{
          width: 84,
          height: 3,
          borderRadius: 2,
          background: colors.accent,
          transformOrigin: "0 50%",
          scale: `${ramp(frame, from + 2, from + 22)} 1`,
        }}
      />
    </div>
  );
};

/** Великий підпис сцени колонкою: номер, назва, речення. */
export const SideHeading: React.FC<
  HeadingProps & { readonly width: number }
> = ({ index, title, text, from = 6, width }) => {
  const { colors, fonts } = useTheme();
  const line = useLine(from);
  return (
    <div
      style={{
        position: "absolute",
        left: 112,
        top: 0,
        bottom: 0,
        width,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 34,
      }}
    >
      <IndexMark index={index} from={from} />
      <div
        style={{
          fontFamily: fonts.head,
          fontWeight: 600,
          fontSize: 88,
          lineHeight: 1.04,
          letterSpacing: "-0.035em",
          color: colors.ink,
          ...line(1),
        }}
      >
        {title}
      </div>
      {text ? (
        <div
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 40,
            lineHeight: 1.3,
            color: colors.muted,
            ...line(2),
          }}
        >
          {text}
        </div>
      ) : null}
    </div>
  );
};

/** Підпис сцени рядком у верхньому лівому куті. */
export const TopHeading: React.FC<HeadingProps> = ({
  index,
  title,
  text,
  from = 6,
}) => {
  const { colors, fonts } = useTheme();
  const line = useLine(from);
  return (
    <div
      style={{
        position: "absolute",
        left: 112,
        top: 92,
        right: 112,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <IndexMark index={index} from={from} />
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 66,
            lineHeight: 1.05,
            letterSpacing: "-0.035em",
            color: colors.ink,
            ...line(1, "x"),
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
            fontSize: 36,
            lineHeight: 1.3,
            color: colors.muted,
            ...line(2, "x"),
          }}
        >
          {text}
        </span>
      ) : null}
    </div>
  );
};
