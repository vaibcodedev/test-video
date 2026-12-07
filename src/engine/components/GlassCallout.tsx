import { useCurrentFrame } from "remotion";

import { ramp } from "../motion";
import { useTheme } from "../project";
import type { Rect } from "../types";

type GlassCalloutProps = {
  /** Елемент, який підсвічується, у координатах батьківського блока (px відео). */
  readonly target: Rect;
  readonly title: string;
  readonly text?: string;
  readonly from: number;
  readonly until?: number;
  /** З якого боку від елемента стоїть картка; `auto` обирає бік, де більше місця. */
  readonly side?: "left" | "right" | "top" | "bottom" | "auto";
  /** Розмір області, у якій картка має вміститися (для `auto`). */
  readonly bounds?: { width: number; height: number };
  readonly gap?: number;
  /** Множник розміру картки, якщо батьківський блок сам масштабований. */
  readonly scale?: number;
};

const CARD_WIDTH = 380;

/** Скляна виноска: рамка навколо елемента, тонка лінія й напівпрозора картка з назвою та поясненням. */
export const GlassCallout: React.FC<GlassCalloutProps> = ({
  target,
  title,
  text,
  from,
  until,
  side = "auto",
  bounds,
  gap = 56,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const exit = until === undefined ? 1 : 1 - ramp(frame, until, until + 10);
  if (frame < from || exit <= 0) return null;

  const cx = target.x + target.w / 2;
  const cy = target.y + target.h / 2;
  const resolved =
    side !== "auto"
      ? side
      : !bounds
        ? "right"
        : bounds.width - (target.x + target.w) >= (CARD_WIDTH + gap) * scale
          ? "right"
          : target.x >= (CARD_WIDTH + gap) * scale
            ? "left"
            : cy > bounds.height / 2
              ? "top"
              : "bottom";
  const horizontal = resolved === "left" || resolved === "right";
  const sign = resolved === "left" || resolved === "top" ? -1 : 1;

  const frameIn = ramp(frame, from, from + 14);
  const line = ramp(frame, from + 6, from + 18);
  const card = ramp(frame, from + 12, from + 26);
  const pad = 10;
  const edge = horizontal
    ? { x: sign > 0 ? target.x + target.w + pad : target.x - pad, y: cy }
    : { x: cx, y: sign > 0 ? target.y + target.h + pad : target.y - pad };

  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: exit }}>
      {/* Рамка навколо елемента: «збирається» з трохи більшої. */}
      <div
        style={{
          position: "absolute",
          left: target.x - pad,
          top: target.y - pad,
          width: target.w + pad * 2,
          height: target.h + pad * 2,
          borderRadius: 18,
          border: `2px solid ${colors.accent}`,
          boxShadow: `0 0 0 6px ${colors.accent}22, 0 0 44px ${colors.accent}66`,
          opacity: frameIn,
          scale: 1.12 - 0.12 * frameIn,
        }}
      />
      <div
        style={{
          position: "absolute",
          background: `linear-gradient(${horizontal ? "90deg" : "180deg"}, ${colors.accent}, ${colors.accent}55)`,
          ...(horizontal
            ? {
                top: edge.y - 1,
                height: 2,
                width: gap * line,
                left: sign > 0 ? edge.x : edge.x - gap * line,
              }
            : {
                left: edge.x - 1,
                width: 2,
                height: gap * line,
                top: sign > 0 ? edge.y : edge.y - gap * line,
              }),
        }}
      />
      <div
        style={{
          position: "absolute",
          width: CARD_WIDTH,
          left: horizontal ? edge.x + sign * gap : edge.x,
          top: horizontal ? edge.y : edge.y + sign * gap,
          translate: horizontal
            ? `${sign > 0 ? 0 : -100}% -50%`
            : `-50% ${sign > 0 ? 0 : -100}%`,
          transformOrigin: horizontal
            ? `${sign > 0 ? 0 : 100}% 50%`
            : `50% ${sign > 0 ? 0 : 100}%`,
          scale: scale * (0.94 + 0.06 * card),
          opacity: card,
          padding: "20px 24px 22px",
          borderRadius: 22,
          background: `linear-gradient(145deg, ${colors.ink}1f, ${colors.ink}0a)`,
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
    </div>
  );
};
