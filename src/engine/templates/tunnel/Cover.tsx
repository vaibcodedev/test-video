import { AbsoluteFill, useCurrentFrame } from "remotion";

import { ramp } from "../../motion";
import { useProject } from "../../project";
import { COVER_FRAMES, COVER_SIZE } from "../../types";
import { Corridor } from "./Corridor";
import { Screen, useWall } from "./Screens";
import { type Cam, clamp, F, place, type Pt } from "./space";

const VP: Pt = { x: 1040, y: 410 };
const GAP = 750;
/** Скільки екранів пролітає за цикл: візерунок повторюється рівно через стільки кроків. */
const CYCLE = 6;
const MARGIN = 88;

// Ліві екрани висять у верхній половині: нижній лівий кут лишається назві роботи.
const CORNERS: readonly (readonly [number, number])[] = [
  [-620, -270],
  [610, 180],
  [-580, -230],
  [630, -180],
  [-650, -290],
  [600, 40],
];

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Картка-прев'ю: нескінченний політ тунелем повз екрани сайту, назва роботи на передньому плані. */
export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { theme, card, Logo } = useProject();
  const { colors, fonts } = theme;
  const wall = useWall();
  // За COVER_FRAMES кадрів камера проходить рівно один цикл візерунка: останній кадр переходить у нульовий.
  const speed = (GAP * CYCLE) / COVER_FRAMES;
  const cam: Cam = { x: 0, y: 0, z: wrap(frame, COVER_FRAMES) * speed };

  const screens: React.ReactNode[] = [];
  if (wall.length) {
    const first = Math.ceil((cam.z - F * 0.6) / GAP);
    const last = Math.floor((cam.z + 5000) / GAP);
    for (let k = last; k >= first; k--) {
      const slot = wrap(k, CYCLE);
      const corner = CORNERS[slot] ?? [0, 0];
      const item = wall[slot % wall.length];
      const on = place(cam, VP, { x: corner[0], y: corner[1], z: k * GAP });
      if (!item || on.dz <= -F * 0.6 || on.s >= 2) continue;
      screens.push(
        <Screen
          key={k}
          item={item}
          x={on.x}
          y={on.y}
          s={on.s}
          opacity={
            ramp(on.dz, 3600, 5000, 1, 0, (v) => v) *
            (1 - ramp(on.s, 1.15, 2, 0, 1, (v) => v))
          }
          dim={clamp(on.dz / 3400, 0, 1) * 0.55}
        />,
      );
    }
  }

  const titleSize = clamp(
    1180 / (Math.max(card.title.length, 4) * 0.74),
    64,
    132,
  );

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <Corridor
        cam={cam}
        vp={VP}
        width={COVER_SIZE.width}
        height={COVER_SIZE.height}
        speed={speed}
        half={{ a: 900, b: 540 }}
      />
      {screens}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 1250px 640px at 0% 100%, ${colors.page}f7 0%, ${colors.page}e0 42%, ${colors.page}00 100%), radial-gradient(ellipse 820px 340px at 0% 0%, ${colors.page}fa 0%, ${colors.page}e0 45%, ${colors.page}00 100%)`,
        }}
      />
      <div style={{ position: "absolute", left: MARGIN, top: MARGIN }}>
        <Logo fontSize={40} />
      </div>
      <div
        style={{
          position: "absolute",
          left: MARGIN,
          bottom: MARGIN,
          width: 1180,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 26,
        }}
      >
        <div
          style={{
            width: 96,
            height: 6,
            borderRadius: 3,
            background: colors.accent,
            boxShadow: `0 0 26px ${colors.accent}`,
          }}
        />
        <div
          style={{
            fontFamily: fonts.head,
            fontWeight: 700,
            fontSize: titleSize,
            lineHeight: 1,
            letterSpacing: "-0.04em",
            color: colors.ink,
            textShadow: "0 10px 50px rgba(0,0,0,0.7)",
          }}
        >
          {card.title}
        </div>
        <div
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 34,
            lineHeight: 1.25,
            color: `${colors.ink}d9`,
            maxWidth: 1180,
          }}
        >
          {card.subtitle}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {card.tags.map((tag) => (
            <span
              key={tag}
              style={{
                fontFamily: fonts.text,
                fontWeight: 600,
                fontSize: 24,
                lineHeight: 1,
                color: colors.ink,
                padding: "0.6em 0.95em",
                borderRadius: 999,
                background: `${colors.card}e6`,
                boxShadow: `inset 0 0 0 1px ${colors.accent}73`,
                whiteSpace: "nowrap",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
