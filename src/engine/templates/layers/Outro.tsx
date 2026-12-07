import { AbsoluteFill, useCurrentFrame } from "remotion";

import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { OutroScene, SceneProps, Shot } from "../../types";
import { mix, type Pose } from "./iso";
import { Crop, Floor, Plane, Stage, SWAP } from "./parts";

const CARD = { w: 620, h: 388 };
const LAYERS = 6;

/** Фінал: шари складаються назад в одну плиту, над нею логотип; кадр гасне в чорне. */
export const Outro: React.FC<SceneProps<OutroScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { shots, story, Logo } = useProject();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const life = frame / total;

  const wall = story.wall
    .map((item) => ({
      shot: shots[item.shot] as Shot | undefined,
      offsetY: item.offsetY ?? 0,
    }))
    .filter((item): item is { shot: Shot; offsetY: number } => !!item.shot)
    .slice(0, LAYERS);
  const pose: Pose = {
    cx: 960,
    cy: 742,
    s: mix(1.04, 1.14, life),
    ax: 58,
    az: mix(-46, -30, life),
    px: 0,
    py: 0,
  };
  const from = SWAP.inFrom;
  const folded = Math.min(from + 34, Math.round(total * 0.52));
  const fold = ramp(frame, from + 4, folded, 0, 1, EASE_IN_OUT);
  const pulse = ramp(frame, folded - 2, folded + 22);
  const glow = ramp(frame, folded - 4, folded + 2) * (1 - 0.6 * pulse);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <Floor pose={pose} />
        <Plane
          pose={pose}
          x={-CARD.w / 2}
          y={-CARD.h / 2}
          w={CARD.w}
          h={CARD.h}
          opacity={0.7 * ramp(frame, from, from + 10)}
          style={{
            background: "rgba(0,0,0,0.85)",
            filter: "blur(30px)",
            borderRadius: 30,
          }}
        />
        {pulse > 0 && pulse < 1 ? (
          <Plane
            pose={pose}
            x={-CARD.w / 2}
            y={-CARD.h / 2}
            w={CARD.w}
            h={CARD.h}
            opacity={(1 - pulse) * 0.9}
            style={{
              borderRadius: 26,
              border: `3px solid ${colors.accent}`,
              boxShadow: `0 0 60px ${colors.accent}88`,
              scale: 1 + 0.75 * pulse,
            }}
          />
        ) : null}
        {wall.map((item, index) => {
          const top = index === wall.length - 1;
          return (
            <Plane
              key={index}
              pose={pose}
              x={-CARD.w / 2}
              y={-CARD.h / 2}
              z={
                20 +
                index * mix(62, 13, fold) +
                (1 - ramp(frame, from + index * 2, from + index * 2 + 14)) * 160
              }
              w={CARD.w}
              h={CARD.h}
              opacity={ramp(frame, from + index * 2, from + index * 2 + 9)}
              style={{
                borderRadius: 22,
                overflow: "hidden",
                boxShadow: `0 0 0 1.5px ${colors.accent}${top ? "cc" : "55"}, 0 0 ${40 + 60 * fold + 80 * glow}px ${colors.accent}${top ? "66" : "00"}`,
              }}
            >
              <Crop
                shot={item.shot}
                src={{
                  x: 0,
                  y: item.offsetY,
                  w: item.shot.width,
                  h: (item.shot.width * CARD.h) / CARD.w,
                }}
                scale={CARD.w / item.shot.width}
              />
              {top ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: colors.accent,
                    opacity: 0.35 * glow,
                  }}
                />
              ) : null}
            </Plane>
          );
        })}
        <AbsoluteFill
          style={{
            alignItems: "center",
            flexDirection: "column",
            gap: 28,
            paddingTop: 128,
          }}
        >
          <div style={{ opacity: ramp(frame, from + 2, from + 10) }}>
            <Logo
              fontSize={124}
              progress={ramp(frame, from + 4, from + 32, 0, 1, (t) => t)}
            />
          </div>
          <div
            style={{
              fontFamily: fonts.text,
              fontWeight: 500,
              fontSize: 38,
              color: colors.muted,
              opacity: ramp(frame, from + 22, from + 36),
              translate: `0px ${(1 - ramp(frame, from + 22, from + 40)) * 22}px`,
            }}
          >
            {scene.text}
          </div>
        </AbsoluteFill>
      </Stage>
      <AbsoluteFill
        style={{
          backgroundColor: "#000",
          opacity: ramp(frame, total - 15, total - 2, 0, 1, EASE_IN_OUT),
        }}
      />
    </AbsoluteFill>
  );
};
