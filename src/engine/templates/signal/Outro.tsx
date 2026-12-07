import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { OutroScene, SceneProps } from "../../types";
import { Atmosphere, Network, Ring, Stage } from "./parts";
import { type Cam, mix } from "./space";

const CENTER = { x: 960, y: 480 };
const RINGS = [42, 52];

/** Фінал: мережа згортається в точку, з неї збирається логотип; кадр гасне в чорне. */
export const Outro: React.FC<SceneProps<OutroScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { Logo } = useProject();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const life = frame / total;
  const cam: Cam = {
    x: 0,
    y: 0,
    z: mix(60, -240, life),
    yaw: mix(0.14, -0.16, life),
    pitch: 0.04,
    cx: CENTER.x,
    cy: CENTER.y,
  };
  const flash = ramp(frame, 34, 46) * (1 - ramp(frame, 46, 74));

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage>
        <Atmosphere y={44} strength={0.7} />
        <Network
          cam={cam}
          time={frame / 24}
          gather={ramp(frame, 8, 48, 0, 1, EASE_IN_OUT)}
          target={{ x: cam.x, y: cam.y, z: cam.z }}
          opacity={0.9}
        />
        <div
          style={{
            position: "absolute",
            left: CENTER.x - 330,
            top: CENTER.y - 330,
            width: 660,
            height: 660,
            borderRadius: "50%",
            background: `radial-gradient(closest-side, ${colors.accent}aa, ${colors.accent}22 45%, transparent)`,
            opacity: flash,
            scale: 0.4 + 0.9 * ramp(frame, 34, 74),
          }}
        />
        {RINGS.map((at) => (
          <Ring
            key={at}
            cx={CENTER.x}
            cy={CENTER.y}
            progress={ramp(frame, at, at + 42, 0, 1, (t) => t)}
            radius={780}
          />
        ))}
        <AbsoluteFill
          style={{
            alignItems: "center",
            flexDirection: "column",
            gap: 34,
            paddingTop: CENTER.y - 76,
          }}
        >
          <div
            style={{
              opacity: ramp(frame, 40, 48),
              scale: mix(0.86, 1, ramp(frame, 40, 66)),
            }}
          >
            <Logo
              fontSize={128}
              progress={ramp(frame, 42, 70, 0, 1, (t) => t)}
            />
          </div>
          <div
            style={{
              fontFamily: fonts.text,
              fontWeight: 500,
              fontSize: 40,
              color: colors.muted,
              textAlign: "center",
              maxWidth: 1500,
              opacity: ramp(frame, 62, 76),
              translate: `0px ${(1 - ramp(frame, 62, 80)) * 24}px`,
            }}
          >
            {scene.text}
          </div>
        </AbsoluteFill>
        <Sfx name="whoosh" at={10} volume={0.25} />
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
