import type React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { Shot } from "../../types";
import { mix } from "./plan";

export type Pt = { x: number; y: number };

export const SAFE = { l: 80, t: 80, r: 1840, b: 1000 };
export const MINI = { w: 330, h: 208 };
export const DECK: Pt = { x: 1610, y: 1012 };
export const DISCARD: Pt = { x: 56, y: 470 };

/** Тло: темне сукно, м'яке світло лампи над центром столу й тонка лінія розмітки. */
export const Felt: React.FC<{ readonly light?: Pt }> = ({
  light = { x: 50, y: 42 },
}) => {
  const { colors } = useTheme();
  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 62% 58% at ${light.x}% ${light.y}%, ${colors.chip} 0%, ${colors.card} 38%, ${colors.page} 78%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 46% 40% at ${light.x}% ${light.y - 6}%, ${colors.accent}1c, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `repeating-linear-gradient(45deg, ${colors.ink}07 0 1px, transparent 1px 5px), repeating-linear-gradient(-45deg, ${colors.ink}05 0 1px, transparent 1px 5px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "-12%",
          top: "7%",
          width: "124%",
          height: "150%",
          borderRadius: "50%",
          boxShadow: `inset 0 0 0 2px ${colors.accent}2e, inset 0 0 0 14px ${colors.ink}05`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 75% 70% at 50% 46%, transparent 45%, rgba(0,0,0,0.62) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** Сорочка картки: ромбовий візерунок, тонка рамка й логотип проєкту. */
export const CardBack: React.FC<{
  readonly logo: number;
  readonly radius: number;
  readonly progress?: number;
}> = ({ logo, radius, progress }) => {
  const { Logo } = useProject();
  const { colors } = useTheme();
  const inset = Math.max(Math.round(logo * 0.28), 5);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: radius,
        overflow: "hidden",
        backgroundColor: colors.card,
        backgroundImage: `repeating-linear-gradient(45deg, ${colors.ink}0d 0 2px, transparent 2px 14px), repeating-linear-gradient(-45deg, ${colors.ink}0d 0 2px, transparent 2px 14px)`,
        boxShadow: `inset 0 0 0 1px ${colors.ink}30`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset,
          borderRadius: Math.max(radius - inset, 2),
          boxShadow: `inset 0 0 0 ${Math.max(logo / 22, 1)}px ${colors.accent}aa`,
        }}
      />
      {logo > 0 ? (
        <div
          style={{
            padding: `${logo * 0.5}px ${logo * 0.8}px`,
            borderRadius: logo,
            background: colors.card,
            boxShadow: `0 0 ${logo}px ${logo * 0.4}px ${colors.card}`,
          }}
        >
          <Logo fontSize={logo} progress={progress} />
        </div>
      ) : null}
    </div>
  );
};

type MiniProps = {
  readonly shot: Shot;
  readonly offsetY?: number;
  readonly w: number;
  readonly h: number;
  readonly radius?: number;
  readonly rim?: number;
};

/** Мала картка з фрагментом сторінки. */
export const Mini: React.FC<MiniProps> = ({
  shot,
  offsetY = 0,
  w,
  h,
  radius = 14,
  rim = 5,
}) => {
  const { colors } = useTheme();
  const inner = w - rim * 2;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: radius,
        background: colors.card,
        boxShadow: `inset 0 0 0 1px ${colors.ink}2a`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: rim,
          top: rim,
          width: inner,
          height: h - rim * 2,
          borderRadius: Math.max(radius - rim, 2),
          overflow: "hidden",
        }}
      >
        <Img
          src={staticFile(shot.file)}
          style={{
            position: "absolute",
            left: 0,
            top: -(offsetY * inner) / shot.width,
            width: inner,
            maxWidth: "none",
          }}
        />
      </div>
    </div>
  );
};

export type WallShot = { shot: Shot; offsetY?: number };

export function useWall(): WallShot[] {
  const { story, shots } = useProject();
  const cards: WallShot[] = [];
  for (const item of story.wall) {
    const shot: Shot | undefined = shots[item.shot];
    if (shot) cards.push({ shot, offsetY: item.offsetY });
  }
  return cards;
}

/** Картка летить із колоди: перші пів шляху видно сорочку, потім вона перевертається обличчям. */
export function flipAt(u: number): { back: boolean; angle: number } {
  return u < 0.5
    ? { back: true, angle: u * 180 }
    : { back: false, angle: (u - 1) * 180 };
}

export type Flight = {
  dx: number;
  dy: number;
  rot: number;
  s: number;
  angle: number;
  back: boolean;
  opacity: number;
};

/** Роздача: шлях від колоди до свого місця; `lt` — лінійний час 0…1. */
export function deal(
  lt: number,
  from: Pt,
  to: Pt,
  smallScale: number,
  restRot = 0,
): Flight {
  const t = EASE_IN_OUT(Math.min(Math.max(lt, 0), 1));
  const flip = flipAt(ramp(lt, 0.2, 0.85, 0, 1, EASE_IN_OUT));
  return {
    dx: (from.x - to.x) * (1 - t),
    dy: (from.y - to.y) * (1 - t) - Math.sin(Math.PI * t) * 70,
    rot: mix(-8, restRot, t),
    s: mix(smallScale, 1, t),
    angle: flip.angle,
    back: flip.back,
    opacity: ramp(lt, 0, 0.1),
  };
}

/** Картку змахують зі столу у відбій. */
export function flick(
  lt: number,
  from: Pt,
  to: Pt,
  smallScale: number,
): Flight {
  const t = EASE_IN_OUT(Math.min(Math.max(lt, 0), 1));
  return {
    dx: (to.x - from.x) * t,
    dy: (to.y - from.y) * t - Math.sin(Math.PI * t) * 40,
    rot: -84 * t,
    s: mix(1, smallScale, t),
    angle: 0,
    back: false,
    opacity: 1 - ramp(t, 0.9, 1, 0, 1, (v) => v),
  };
}

export const REST: Flight = {
  dx: 0,
  dy: 0,
  rot: 0,
  s: 1,
  angle: 0,
  back: false,
  opacity: 1,
};

export function flightTransform(f: Flight): string | undefined {
  if (f.dx === 0 && f.dy === 0 && f.rot === 0 && f.s === 1 && f.angle === 0)
    return undefined;
  const turn =
    f.angle === 0 ? "" : ` perspective(2400px) rotateY(${f.angle}deg)`;
  return `translate(${f.dx}px, ${f.dy}px) rotate(${f.rot}deg)${turn} scale(${f.s})`;
}

type TableProps = {
  readonly deck?: Pt;
  readonly fan?: boolean;
  readonly discard?: boolean;
};

/** Решта колоди на краях столу: відбій ліворуч, віяло й стос сорочкою догори праворуч унизу. Ледь «дихає». */
export const Table: React.FC<TableProps> = ({
  deck = DECK,
  fan = true,
  discard = true,
}) => {
  const frame = useCurrentFrame();
  const wall = useWall();
  const breathe = (index: number) => Math.sin(frame / 38 + index * 1.3);
  const place = (
    key: string,
    at: Pt,
    rot: number,
    children: React.ReactNode,
    dim = 1,
  ) => (
    <div
      key={key}
      style={{
        position: "absolute",
        left: at.x - MINI.w / 2,
        top: at.y - MINI.h / 2,
        width: MINI.w,
        height: MINI.h,
        rotate: `${rot}deg`,
        borderRadius: 14,
        boxShadow: "0 18px 40px -14px rgba(0,0,0,0.85)",
        filter: dim < 1 ? `brightness(${dim})` : undefined,
      }}
    >
      {children}
    </div>
  );
  const pivot = { x: deck.x - 330, y: deck.y + 418 };

  return (
    <>
      {discard
        ? wall.slice(5, 8).map((card, index) =>
            place(
              `discard-${index}`,
              {
                x: DISCARD.x + index * 9,
                y: DISCARD.y + (index - 1) * 30 + breathe(index + 7) * 2,
              },
              83 + index * 6 + breathe(index + 4) * 0.7,
              <Mini
                shot={card.shot}
                offsetY={card.offsetY}
                w={MINI.w}
                h={MINI.h}
              />,
              0.55,
            ),
          )
        : null}
      {fan
        ? wall.slice(1, 5).map((card, index) => {
            const a =
              ((-28 + index * 9 + breathe(index) * 0.9) * Math.PI) / 180;
            return place(
              `fan-${index}`,
              {
                x: pivot.x + 470 * Math.sin(a),
                y: pivot.y - 470 * Math.cos(a),
              },
              (a * 180) / Math.PI,
              <Mini
                shot={card.shot}
                offsetY={card.offsetY}
                w={MINI.w}
                h={MINI.h}
              />,
              0.8,
            );
          })
        : null}
      {Array.from({ length: 5 }, (_, index) =>
        place(
          `deck-${index}`,
          { x: deck.x - index * 2.5, y: deck.y - index * 3.5 },
          -8 + breathe(11) * 0.4,
          <CardBack logo={index === 4 ? 24 : 0} radius={14} />,
        ),
      )}
    </>
  );
};

type CaptionProps = {
  readonly index: string;
  readonly title: string;
  readonly text: string;
  readonly from?: number;
  readonly until?: number;
  readonly width?: number;
};

export const CAPTION = { x: 190, y: 892, w: 700, h: 108 };

/** Підпис сцени внизу ліворуч: номер, назва й рядок пояснення. */
export const Caption: React.FC<CaptionProps> = ({
  index,
  title,
  text,
  from = 8,
  until,
  width = CAPTION.w,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const show =
    ramp(frame, from, from + 14) *
    (until === undefined ? 1 : 1 - ramp(frame, until, until + 8));
  return (
    <div
      style={{
        position: "absolute",
        left: CAPTION.x,
        top: CAPTION.y,
        width,
        opacity: show,
        translate: `0px ${(1 - ramp(frame, from, from + 18)) * 18}px`,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 26,
            color: colors.accent,
            letterSpacing: "0.02em",
          }}
        >
          {index}
        </span>
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 38,
            lineHeight: 1,
            letterSpacing: "-0.03em",
            color: colors.ink,
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </span>
      </div>
      <span
        style={{
          fontFamily: fonts.text,
          fontWeight: 500,
          fontSize: 24,
          lineHeight: 1.25,
          color: `${colors.ink}b8`,
        }}
      >
        {text}
      </span>
    </div>
  );
};
