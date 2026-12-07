import { useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { ramp, track } from "../../motion";
import { useTheme } from "../../project";
import type { FeaturesScene, SceneProps } from "../../types";
import { Atmosphere, glass, Network, Stage, TopHeading } from "./parts";
import { type Cam, clamp, FOCAL, mix } from "./space";

const CARD = { w: 660, h: 390 };
const RADIUS = 880;
const STEP = (50 * Math.PI) / 180;
const MOVE = 16;
const CENTER = { x: 960, y: 610 };

/** Можливості: скляні картки стоять на дузі в глибині, дуга прокручується — кожна по черзі виходить наперед. */
export const Features: React.FC<SceneProps<FeaturesScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const life = frame / total;
  const count = scene.items.length;
  const settled = 20 + count * 7;
  const dwell = (total - settled - 20) / Math.max(count, 1);

  const keys: [number, number][] = [[0, 0]];
  for (let index = 1; index < count; index++)
    keys.push(
      [settled + index * dwell - MOVE, index - 1],
      [settled + index * dwell, index],
    );
  const active = track(frame, keys);
  const cam: Cam = {
    x: mix(-160, 160, life),
    y: 0,
    z: -200,
    yaw: mix(-0.1, 0.1, life),
    pitch: 0,
    cx: 960,
    cy: 540,
  };

  const cards = scene.items.map((item, index) => {
    const offset = index - active;
    const angle = clamp(offset, -3, 3) * STEP;
    const enter = ramp(frame, 8 + index * 7, 32 + index * 7);
    const z = RADIUS * (1 - Math.cos(angle)) + (1 - enter) * 500;
    const k = FOCAL / (FOCAL + z);
    return {
      item,
      index,
      angle,
      enter,
      k,
      z,
      near: clamp(1 - Math.abs(offset)),
      x: CENTER.x + RADIUS * Math.sin(angle) * k,
      y:
        CENTER.y +
        ((1 - enter) * 240 + 9 * Math.sin(frame / 26 + index * 1.8)) * k,
      fade: clamp(2.7 - Math.abs(offset)),
    };
  });

  return (
    <Stage>
      <Atmosphere y={58} strength={0.9} />
      <Network cam={cam} time={frame / 24} opacity={0.4} />
      {cards.map((card) => (
        <div
          key={card.index}
          style={{
            position: "absolute",
            left: card.x - CARD.w / 2,
            top: card.y - CARD.h / 2,
            width: CARD.w,
            minHeight: CARD.h,
            zIndex: Math.round(2000 - card.z),
            transform: `perspective(1700px) scale(${card.k}) rotateY(${(-card.angle * 180 * 0.55) / Math.PI}deg)`,
            opacity:
              ramp(frame, 8 + card.index * 7, 22 + card.index * 7) * card.fade,
            // Затемнення фільтром, а не прозорістю: крізь напівпрозору картку просвічував би текст дальшої.
            filter:
              card.near < 0.98
                ? `brightness(${mix(0.5, 1, card.near)}) blur(${(1 - card.near) * 2.5}px)`
                : undefined,
            padding: "40px 44px 44px",
            borderRadius: 36,
            display: "flex",
            flexDirection: "column",
            gap: 18,
            ...glass(colors, card.near),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: colors.accent,
                boxShadow: `0 0 ${10 + 22 * card.near}px ${colors.accent}`,
              }}
            />
            <span
              style={{
                flex: 1,
                height: 2,
                background: `linear-gradient(90deg, ${colors.accent}, transparent)`,
                transformOrigin: "0 50%",
                scale: `${0.25 + 0.75 * card.near} 1`,
              }}
            />
          </div>
          <span
            style={{
              fontFamily: fonts.head,
              fontWeight: 600,
              fontSize: 46,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: colors.ink,
            }}
          >
            {card.item.title}
          </span>
          <span
            style={{
              fontFamily: fonts.text,
              fontWeight: 500,
              fontSize: 37,
              lineHeight: 1.28,
              color: card.near > 0.5 ? colors.ink : colors.muted,
            }}
          >
            {card.item.text}
          </span>
        </div>
      ))}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 946,
          display: "flex",
          justifyContent: "center",
          gap: 14,
          opacity: ramp(frame, settled - 10, settled + 6),
        }}
      >
        {cards.map((card) => (
          <span
            key={card.index}
            style={{
              width: mix(18, 76, card.near),
              height: 8,
              borderRadius: 4,
              background: card.near > 0.5 ? colors.accent : colors.chip,
            }}
          />
        ))}
      </div>
      <TopHeading index={scene.index} title={scene.title} />
      <Sfx name="whoosh" at={6} volume={0.22} />
      {scene.items.slice(1).map((_, index) => (
        <Sfx
          key={index}
          name="switch"
          at={Math.round(settled + (index + 1) * dwell - MOVE)}
          volume={0.2}
        />
      ))}
    </Stage>
  );
};
