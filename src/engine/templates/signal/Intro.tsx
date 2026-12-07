import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { IntroScene, SceneProps } from "../../types";
import { Atmosphere, Network, Ring, Stage } from "./parts";
import { type Cam, mix } from "./space";

const CENTER = { x: 960, y: 455 };
const RINGS = [34, 43, 52];

/** Вступ: мережа вузлів стягується в точку, з неї розходяться кільця сигналу й збирається логотип. */
export const Intro: React.FC<SceneProps<IntroScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { Logo } = useProject();
  const { colors, fonts } = useTheme();
  const life = frame / scene.durationInFrames;
  const cam: Cam = {
    x: 0,
    y: 0,
    z: mix(-260, 120, life),
    yaw: mix(-0.3, 0.12, life),
    pitch: 0.04,
    cx: CENTER.x,
    cy: CENTER.y,
  };
  const flash = ramp(frame, 26, 38) * (1 - ramp(frame, 38, 64));
  const echo = (frame - 70) / 46;

  return (
    <Stage>
      <Atmosphere y={42} strength={0.6 + 0.6 * ramp(frame, 20, 50)} />
      <Network
        cam={cam}
        time={frame / 24}
        gather={ramp(frame, 4, 40, 0, 1, EASE_IN_OUT)}
        share={0.5}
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
          scale: 0.4 + 0.9 * ramp(frame, 26, 64),
        }}
      />
      {RINGS.map((at) => (
        <Ring
          key={at}
          cx={CENTER.x}
          cy={CENTER.y}
          progress={ramp(frame, at, at + 40, 0, 1, (t) => t)}
          radius={760}
        />
      ))}
      <Ring
        cx={CENTER.x}
        cy={CENTER.y}
        progress={echo}
        radius={900}
        strength={0.5}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 44% 34% at 50% 45%, ${colors.page}cc 0%, ${colors.page}88 55%, transparent 100%)`,
          opacity: ramp(frame, 36, 54),
        }}
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          flexDirection: "column",
          gap: 36,
          paddingTop: CENTER.y - 80,
        }}
      >
        <div
          style={{
            opacity: ramp(frame, 34, 42),
            scale: mix(0.86, 1, ramp(frame, 34, 60)),
          }}
        >
          <Logo fontSize={132} progress={ramp(frame, 36, 66, 0, 1, (t) => t)} />
        </div>
        <div
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 42,
            color: colors.ink,
            textAlign: "center",
            maxWidth: 1500,
            opacity: ramp(frame, 54, 68),
            translate: `0px ${(1 - ramp(frame, 54, 72)) * 26}px`,
          }}
        >
          {scene.subtitle}
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 16,
            maxWidth: 1500,
            marginTop: 8,
          }}
        >
          {scene.chips.map((chip, index) => (
            <Chip key={chip} from={64 + index * 5} fontSize={30}>
              {chip}
            </Chip>
          ))}
        </div>
      </AbsoluteFill>
      <Sfx name="whoosh" at={8} volume={0.3} />
    </Stage>
  );
};
