import { createContext, useContext } from "react";
import type React from "react";
import { useCurrentFrame } from "remotion";

import { ShotView } from "../engine/components/ShotView";
import { ramp } from "../engine/motion";
import type { Shot } from "../engine/types";
import type { CaseProps } from "./types";

const Context = createContext<CaseProps | null>(null);
export const CaseProvider = Context.Provider;

export function useCase(): CaseProps {
  const value = useContext(Context);
  if (!value) throw new Error("Немає даних кейсу.");
  return value;
}

export function useShot(name: string): Shot {
  const shot = useCase().shots[name];
  if (!shot) throw new Error(`Немає знімка «${name}» у shots.json.`);
  return shot;
}

export const INK = "#141414";
const LIGHT = "#ECE8E1";
const DARK = "#17171B";

function luminance(hex: string): number {
  const value = parseInt(hex.slice(1), 16);
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255];
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** Колір тексту, який читається на цьому тлі. */
export const inkOn = (background: string) =>
  luminance(background) > 0.45 ? INK : "#ffffff";

/** Тло сцени контрастне до сайту: інакше темний сайт зникає на темному. */
export function useStage(accent: boolean): string {
  const { data, siteColor } = useCase();
  if (accent) return data.color;
  return data.background ?? (luminance(siteColor) < 0.45 ? LIGHT : DARK);
}

export const Headline: React.FC<{
  children: string;
  color: string;
  width: number;
  style?: React.CSSProperties;
}> = ({ children, color, width, style }) => {
  const frame = useCurrentFrame();
  const longest = Math.max(...children.split("\n").map((line) => line.length));
  // Unbounded широкий: розмір підбирається так, щоб найдовший рядок вліз у колонку.
  const size = Math.max(58, Math.min(104, width / (longest * 0.76)));
  const reveal = ramp(frame, 0, 20);
  return (
    <div
      style={{
        width,
        fontFamily: "Unbounded",
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.1,
        letterSpacing: "-0.035em",
        color,
        whiteSpace: "pre-wrap",
        textWrap: "balance",
        opacity: reveal,
        translate: `0 ${(1 - reveal) * 48}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Вікно без «хрому» браузера: тільки сам продукт. */
export const Screen: React.FC<{
  width: number;
  height: number;
  radius?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ width, height, radius = 24, style, children }) => {
  const { siteColor } = useCase();
  return (
    <div
      style={{
        position: "absolute",
        width,
        height,
        borderRadius: radius,
        overflow: "hidden",
        background: siteColor,
        boxShadow:
          "0 2px 6px rgba(20,14,4,.18), 0 40px 90px -20px rgba(20,14,4,.45)",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const Phone: React.FC<{
  name: string;
  width: number;
  scroll?: number;
  style?: React.CSSProperties;
}> = ({ name, width, scroll = 0, style }) => {
  const shot = useShot(name);
  const bezel = width * 0.03;
  const inner = width - bezel * 2;
  const height = (inner * 844) / 390;
  return (
    <Screen
      width={width}
      height={height + bezel * 2}
      radius={width * 0.15}
      style={{ background: "#111", ...style }}
    >
      <div
        style={{
          position: "absolute",
          left: bezel,
          top: bezel,
          width: inner,
          height,
          borderRadius: width * 0.12,
          overflow: "hidden",
        }}
      >
        <ShotView
          shot={shot}
          width={inner}
          height={height}
          scroll={scroll}
          pinTop={scroll ? undefined : null}
          pinBottom={null}
        />
      </div>
    </Screen>
  );
};

export const Cursor: React.FC<{ x: number; y: number; press: boolean }> = ({
  x,
  y,
  press,
}) => (
  <svg
    width={64}
    height={64}
    viewBox="0 0 24 24"
    style={{
      position: "absolute",
      left: x,
      top: y,
      scale: press ? "0.82" : "1",
      transformOrigin: "20% 10%",
      filter: "drop-shadow(0 6px 10px rgba(0,0,0,.45))",
    }}
  >
    <path
      d="M4 2l15 12.2-6.6.5 3.7 6.6-2.9 1.5-3.6-6.8L4 20.5z"
      fill="#fff"
      stroke="#111"
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
  </svg>
);
