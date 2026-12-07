import { loadFont } from "@remotion/fonts";
import { createContext, useContext, useEffect, useState } from "react";
import type React from "react";
import { Easing, staticFile, useCurrentFrame, useDelayRender } from "remotion";

import type { Shot } from "../../engine/types";
import { tween } from "../kit";
import type { BrutalProps, SpriteName, StickerSpec } from "./types";

export const PAPER = "#EEEADF";
export const BLACK = "#111111";
export const WHITE = "#FFFFFF";
export const MONO = "Mono";
export const POSTER = "Poster";
export const LOGO_FONT = "Unbounded";

export const MOVE = Easing.bezier(0.75, 0, 0.15, 1);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const Context = createContext<BrutalProps | null>(null);
export const BrutalProvider = Context.Provider;

export function useBrutal() {
  const value = useContext(Context);
  if (!value) throw new Error("Немає даних кейсу.");
  const accent = value.data.color;
  const n = parseInt(accent.slice(1), 16);
  const light =
    (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) /
      255 >
    0.4;
  return { ...value, accent, onAccent: light ? BLACK : WHITE };
}

export function shotOf(shots: Record<string, Shot>, name: string): Shot {
  const shot = shots[name];
  if (!shot) throw new Error(`Немає знімка «${name}» у shots.json.`);
  return shot;
}

export function rectOf(
  shots: Record<string, Shot>,
  name: string,
  spot: string,
) {
  const rect = shotOf(shots, name).hotspots[spot];
  if (!rect) throw new Error(`У знімку «${name}» немає елемента «${spot}».`);
  return rect;
}

// ───── Піксельні спрайти: «x» — чорний, «o» — акцент, «w» — білий ─────
const SPRITES: Record<SpriteName, string[]> = {
  hand: [
    "....xx.......",
    "...xwwx......",
    "...xwwx......",
    "...xwwx......",
    "...xwwxxx....",
    "...xwwxwwxx..",
    "xx.xwwxwwxwx.",
    "xwxxwwwwwwwx.",
    "xwwxwwwwwwwx.",
    ".xwwwwwwwwwx.",
    "..xwwwwwwwwx.",
    "..xwwwwwwwx..",
    "...xwwwwwwx..",
    "...xxxxxxxx..",
  ],
  heart: [
    ".xx...xx.",
    "xoox.xoox",
    "xowoxooox",
    "xoooooox.",
    ".xooooox.",
    "..xooox..",
    "...xox...",
    "....x....",
  ],
  bolt: [
    "....xxxx",
    "...xooox",
    "..xooox.",
    ".xooxxx.",
    "xoooooox",
    "xxxxoox.",
    "...xox..",
    "..xox...",
    "..xx....",
  ],
  star: [
    "....x....",
    "....x....",
    "...xox...",
    "..xooox..",
    "xxoooooxx",
    "..xooox..",
    "...xox...",
    "....x....",
    "....x....",
  ],
  check: [
    "........xx",
    ".......xox",
    "......xox.",
    "xx...xox..",
    "xox.xox...",
    ".xoxox....",
    "..xox.....",
    "...x......",
  ],
  cart: [
    "xx..........",
    ".xx.........",
    "..xxxxxxxxxx",
    "..xoooooooox",
    "...xooooooox",
    "...xoooooox.",
    "....xxxxxxx.",
    "............",
    "....xx...xx.",
    "....xx...xx.",
  ],
};

export const Pixels: React.FC<{ name: SpriteName; px: number }> = ({
  name,
  px,
}) => {
  const { accent } = useBrutal();
  const rows = SPRITES[name];
  const width = Math.max(...rows.map((row) => row.length));
  const fill: Record<string, string> = { x: BLACK, o: accent, w: WHITE };
  return (
    <svg
      width={width * px}
      height={rows.length * px}
      shapeRendering="crispEdges"
    >
      {rows.flatMap((row, y) =>
        row
          .split("")
          .map((cell, x) =>
            fill[cell] ? (
              <rect
                key={`${x}-${y}`}
                x={x * px}
                y={y * px}
                width={px}
                height={px}
                fill={fill[cell]}
              />
            ) : null,
          ),
      )}
    </svg>
  );
};

/** Поява «кадрами», як у старій грі. */
function stepped(frame: number, from: number, to: number): number {
  const steps = [0, 0.5, 1.2, 0.92, 1];
  if (frame < from || frame >= to + 12) return 0;
  if (frame >= to) return steps[Math.max(0, 2 - Math.floor((frame - to) / 4))];
  return steps[Math.min(4, Math.floor((frame - from) / 4))];
}

const CORNERS = {
  tl: { x: 80, y: 250, tilt: -7 },
  tr: { x: 1500, y: 215, tilt: 6 },
  bl: { x: 120, y: 850, tilt: -5 },
  br: { x: 1490, y: 840, tilt: 5 },
};

export const Sticker: React.FC<
  StickerSpec & {
    from: number;
    to: number;
    x?: number;
    y?: number;
    tilt?: number;
  }
> = ({ from, to, x, y, tilt, at = "tr", sprite, text, accent }) => {
  const frame = useCurrentFrame();
  const theme = useBrutal();
  const scale = stepped(frame, from, to);
  if (!scale) return null;
  const corner = CORNERS[at];
  return (
    <div
      style={{
        position: "absolute",
        left: x ?? corner.x,
        top: y ?? corner.y,
        scale: String(scale),
        rotate: `${tilt ?? corner.tilt}deg`,
        background: accent ? theme.accent : WHITE,
        border: `5px solid ${BLACK}`,
        boxShadow: `8px 8px 0 ${BLACK}`,
        padding: text ? "10px 26px" : 18,
        display: "flex",
        alignItems: "center",
        gap: 16,
        fontFamily: MONO,
        fontWeight: 800,
        fontSize: 36,
        color: accent ? theme.onAccent : BLACK,
        whiteSpace: "nowrap",
        zIndex: 7,
      }}
    >
      {sprite ? <Pixels name={sprite} px={text ? 5 : 9} /> : null}
      {text}
    </div>
  );
};

/** Рука під'їжджає, натискає, і від кліку розлітаються квадратики. */
export const Hand: React.FC<{ at: number; x: number; y: number }> = ({
  at,
  x,
  y,
}) => {
  const frame = useCurrentFrame();
  const { accent } = useBrutal();
  if (frame < at - 40 || frame >= at + 18) return null;
  const t = tween(frame, at - 40, 34, 0, 1, MOVE);
  const press = frame >= at - 4 && frame < at + 8;
  const burst = frame - at;
  return (
    <>
      {burst >= 0 && burst < 16
        ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const angle = (i / 8) * Math.PI * 2;
            const radius = 36 + Math.floor(burst / 4) * 18;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: x + Math.cos(angle) * radius - 7,
                  top: y + Math.sin(angle) * radius - 7,
                  width: 14,
                  height: 14,
                  background: accent,
                  border: `3px solid ${BLACK}`,
                  zIndex: 9,
                }}
              />
            );
          })
        : null}
      <div
        style={{
          position: "absolute",
          left: mix(x + 330, x - 26, t),
          top: mix(y + 320, y - 4, t),
          scale: press ? "0.85" : "1",
          zIndex: 10,
        }}
      >
        <Pixels name="hand" px={7} />
      </div>
    </>
  );
};

const LATIN = "U+0000-00FF,U+2000-206F,U+2122";
const CYRILLIC = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";

/** Рендерить дітей лише після шрифтів. */
export const Fonts: React.FC<{ id: string; children: React.ReactNode }> = ({
  id,
  children,
}) => {
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Шрифти brutal"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const faces = [
      ["latin", LATIN],
      ["cyrillic", CYRILLIC],
    ].flatMap(([subset, unicodeRange]) => [
      loadFont({
        family: MONO,
        url: staticFile(`fonts/jetbrains-mono-${subset}-wght-normal.woff2`),
        weight: "100 800",
        unicodeRange,
      }),
      loadFont({
        family: POSTER,
        url: staticFile(
          `fonts/fira-sans-extra-condensed-${subset}-900-normal.woff2`,
        ),
        weight: "900",
        unicodeRange,
      }),
      loadFont({
        family: LOGO_FONT,
        url: staticFile(`${id}/fonts/unbounded-${subset}-wght-normal.woff2`),
        weight: "200 900",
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
