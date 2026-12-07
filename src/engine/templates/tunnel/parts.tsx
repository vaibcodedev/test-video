import { useCurrentFrame } from "remotion";

import { ramp } from "../../motion";
import { useTheme } from "../../project";
import type { Rect } from "../../types";
import { CARD_IN, type Side } from "./plan";
import { clamp } from "./space";

export const CARD_W = 440;
/** Поле кадру, за яке текст не виходить. */
export const SAFE = { l: 80, t: 80, r: 1840, b: 1000 };

export type CardSpot = {
  /** Ціль у координатах кадру. */
  target: Rect;
  side: Side;
  x: number;
  cy: number;
};

/** Де стати картці: у вільному полі збоку від сторінки `page`, на висоті цілі. */
export function placeCard(target: Rect, page: Rect, side: Side): CardSpot {
  const x =
    side === "right"
      ? Math.min(
          Math.max(page.x + page.w, target.x + target.w) + 34,
          SAFE.r - CARD_W,
        )
      : Math.max(Math.min(page.x, target.x) - 34 - CARD_W, SAFE.l);
  return {
    target,
    side,
    x,
    cy: clamp(target.y + target.h / 2, SAFE.t + 140, SAFE.b - 140),
  };
}

/** Картка біля цілі, коли сторінка займає весь кадр: з того боку, де є місце. */
export function placeCardBeside(target: Rect): CardSpot {
  const right = target.x + target.w + 56;
  const left = target.x - 56 - CARD_W;
  const side: Side =
    right + CARD_W <= SAFE.r || left < SAFE.l ? "right" : "left";
  return {
    target,
    side,
    x: side === "right" ? Math.min(right, SAFE.r - CARD_W) : left,
    cy: clamp(target.y + target.h / 2, SAFE.t + 140, SAFE.b - 140),
  };
}

type CalloutProps = CardSpot & {
  readonly title: string;
  readonly text?: string;
  readonly from: number;
  readonly until: number;
};

/** Скляна картка виноски й лінія до цілі; рамку довкола цілі малює сама сторінка. */
export const Callout: React.FC<CalloutProps> = ({
  target,
  side,
  x,
  cy,
  title,
  text,
  from,
  until,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const exit = 1 - ramp(frame, until, until + 8);
  if (frame < from || exit <= 0) return null;
  const line = ramp(frame, from, from + 9);
  const card = ramp(frame, from + 2, from + CARD_IN);
  const sx = side === "right" ? target.x + target.w + 8 : target.x - 8;
  const ex = side === "right" ? x : x + CARD_W;
  const sy = clamp(cy, target.y + 10, target.y + target.h - 10);
  const mx = (sx + ex) / 2;
  const length = Math.abs(ex - sx) + Math.abs(cy - sy);
  const apart = side === "right" ? ex > sx + 6 : ex < sx - 6;

  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: exit }}>
      {apart ? (
        <svg
          width={1}
          height={1}
          style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
        >
          <path
            d={`M ${sx} ${sy} H ${mx} V ${cy} H ${ex}`}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2}
            strokeDasharray={length}
            strokeDashoffset={length * (1 - line)}
          />
          <circle cx={sx} cy={sy} r={5 * line} fill={colors.accent} />
        </svg>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: x,
          top: cy,
          width: CARD_W,
          boxSizing: "border-box",
          translate: "0px -50%",
          transformOrigin: `${side === "right" ? 0 : 100}% 50%`,
          scale: 0.94 + 0.06 * card,
          opacity: card,
          padding: "24px 28px 26px",
          borderRadius: 24,
          background: `linear-gradient(145deg, ${colors.ink}24, ${colors.ink}0d), ${colors.page}b8`,
          backdropFilter: "blur(26px) saturate(1.4)",
          boxShadow: `inset 0 0 0 1px ${colors.ink}2e, inset 0 1px 0 ${colors.ink}40, 0 30px 70px -20px rgba(0,0,0,0.8), 0 0 70px -30px ${colors.accent}`,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: colors.accent,
              boxShadow: `0 0 14px ${colors.accent}`,
              flexShrink: 0,
              translate: "0px -3px",
            }}
          />
          <span
            style={{
              fontFamily: fonts.head,
              fontWeight: 600,
              fontSize: 28,
              lineHeight: 1.18,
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
              fontSize: 25,
              lineHeight: 1.3,
              color: `${colors.ink}d1`,
            }}
          >
            {text}
          </span>
        ) : null}
      </div>
    </div>
  );
};

type CaptionProps = {
  readonly index: string;
  readonly title: string;
  readonly text?: string;
  readonly width?: number;
  readonly size?: number;
  readonly stacked?: boolean;
};

/** Підпис розділу: номер кольором акценту, назва й один рядок пояснення. */
export const Caption: React.FC<CaptionProps> = ({
  index,
  title,
  text,
  width,
  size = 32,
  stacked = false,
}) => {
  const { colors, fonts } = useTheme();
  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: stacked ? "column" : "row",
        alignItems: stacked ? "flex-start" : "baseline",
        gap: stacked ? 14 : 26,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 16,
          fontFamily: fonts.head,
          fontWeight: 600,
          fontSize: size,
          lineHeight: 1.1,
          letterSpacing: "-0.02em",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ color: colors.accent }}>{index}</span>
        <span style={{ color: colors.ink }}>{title}</span>
      </div>
      {text ? (
        <span
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: size * 0.8,
            lineHeight: 1.3,
            color: colors.muted,
          }}
        >
          {text}
        </span>
      ) : null}
    </div>
  );
};
