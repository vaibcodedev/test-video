import { loadFont } from "@remotion/fonts";
import { createContext, useContext, useEffect, useState } from "react";
import type React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useDelayRender,
} from "remotion";

import type { Shot } from "../engine/types";
import type { CaseProps } from "./types";

// ───── Кольори: темний, світлий і колір проєкту ─────
export const INK = "#111113";
export const PAPER = "#F3EFE6";
export const FPS = 60;
/** Удар сітки 120 BPM. */
export const BEAT = 30;
/** Тривалість переходу між сценами. */
export const PUSH = 32;

function luminance(hex: string): number {
  const value = parseInt(hex.slice(1), 16);
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255];
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

const Context = createContext<CaseProps | null>(null);
export const CaseProvider = Context.Provider;

export function useCase() {
  const value = useContext(Context);
  if (!value) throw new Error("Немає даних кейсу.");
  const accent = value.data.color;
  const light = luminance(accent) > 0.4;
  return {
    ...value,
    accent,
    /** Текст на кольорі проєкту та другий контрастний до нього. */
    onAccent: light ? INK : PAPER,
    alt: light ? PAPER : INK,
  };
}

export function useShot(name: string): Shot {
  const shot = useCase().shots[name];
  if (!shot) throw new Error(`Немає знімка «${name}» у shots.json.`);
  return shot;
}

// ───── Рух ─────
export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const IN_OUT = Easing.bezier(0.65, 0, 0.25, 1);
export const MORPH = Easing.bezier(0.7, 0, 0.2, 1);

export const tween = (
  frame: number,
  from: number,
  length: number,
  a: number,
  b: number,
  easing = OUT,
) =>
  interpolate(frame, [from, from + length], [a, b], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

// ───── Шрифти й вимір тексту ─────
const RANGES = {
  latin: "U+0000-00FF,U+2000-206F,U+2122",
  cyrillic: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
};

/** Рендерить дітей лише після шрифтів: інакше розміри слів порахуються неправильно. */
export const Fonts: React.FC<{ id: string; children: React.ReactNode }> = ({
  id,
  children,
}) => {
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Шрифти кейсу"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const faces = Object.entries(RANGES).flatMap(([subset, unicodeRange]) => [
      ...["700", "800", "900"].map((weight) =>
        loadFont({
          family: "Poster",
          url: staticFile(
            `fonts/fira-sans-extra-condensed-${subset}-${weight}-normal.woff2`,
          ),
          weight,
          unicodeRange,
        }),
      ),
      loadFont({
        family: "Onest",
        url: staticFile(`${id}/fonts/onest-${subset}-wght-normal.woff2`),
        weight: "100 900",
        unicodeRange,
      }),
    ]);
    void Promise.all(faces).then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [id, handle, continueRender]);

  return ready ? <>{children}</> : null;
};

let canvas: CanvasRenderingContext2D | null = null;

/** Ширина тексту у Poster 900, поділена на кегль. */
export function widthPerPx(text: string): number {
  canvas ??= document.createElement("canvas").getContext("2d");
  if (!canvas) return text.length * 0.45;
  canvas.font = "900 100px Poster";
  return canvas.measureText(text).width / 100;
}

/** Кегль, щоб найдовший рядок уліз у ширину; не більший за max. */
export const fit = (lines: string[], width: number, max: number) =>
  Math.min(max, width / Math.max(...lines.map(widthPerPx), 0.1));

/** Fira Sans: висота великої літери в частках кегля. */
export const CAP = 0.703;

// ───── Спільні елементи ─────

export const Grid: React.FC<{ color: string }> = ({ color }) => (
  <AbsoluteFill
    style={{
      backgroundImage: `linear-gradient(${color} 2px, transparent 2px), linear-gradient(90deg, ${color} 2px, transparent 2px)`,
      backgroundSize: "60px 60px",
      opacity: 0.08,
    }}
  />
);

/** Камера: лише рівний повільний наїзд, без поштовхів. */
export const Camera: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <AbsoluteFill style={{ scale: String(1 + useCurrentFrame() * 0.00008) }}>
    {children}
  </AbsoluteFill>
);

/** Слово по буквах: кожна піднімається на мить пізніше за попередню. */
export const Letters: React.FC<{
  text: string;
  /** Верх великих літер. */
  top: number;
  cap: number;
  color: string;
  at: number;
}> = ({ text, top, cap, color, at }) => {
  const frame = useCurrentFrame();
  const size = cap / CAP;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: top - size * 0.132,
        display: "flex",
        justifyContent: "center",
        fontFamily: "Poster",
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1,
        whiteSpace: "pre",
        color,
      }}
    >
      {text.split("").map((letter, i) => (
        <span
          key={i}
          style={{
            display: "inline-block",
            opacity: tween(frame, at + i * 3, 10, 0, 1),
            translate: `0 ${tween(frame, at + i * 3, 26, 140, 0)}px`,
            rotate: `${tween(frame, at + i * 3, 26, 8, 0)}deg`,
          }}
        >
          {letter}
        </span>
      ))}
    </div>
  );
};

/** Курсор: під'їжджає до кнопки й натискає. */
export const Pointer: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  start: number;
  click: number;
}> = ({ from, to, start, click }) => {
  const frame = useCurrentFrame();
  const press = frame >= click - 4 && frame < click + 6;
  return (
    <svg
      width={96}
      height={96}
      viewBox="0 0 24 24"
      style={{
        position: "absolute",
        left: tween(frame, start, 36, from.x, to.x),
        top: tween(frame, start, 36, from.y, to.y),
        scale: press ? "0.84" : "1",
        opacity: tween(frame, click + 12, 14, 1, 0),
        filter: "drop-shadow(0 8px 12px rgba(0,0,0,.35))",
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
};
