import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { OutroScene, SceneProps } from "../../types";
import { Corridor } from "./Corridor";
import { alpha, type Cam, clamp, place, type Pt } from "./space";

const VP: Pt = { x: 960, y: 470 };
/** Довжина останнього відтинку тунелю й відстань від його краю до логотипа. */
const END = 3000;
const BEYOND = 500;
const FLY = 36;

/** Фінал: камера вилітає з тунелю у світло, де стоїть логотип; кадр гасне. */
export const Outro: React.FC<SceneProps<OutroScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { Logo, width, height } = useProject();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const camAt = (at: number): Cam => ({
    x: 0,
    y: 0,
    z: ramp(at, 0, FLY, 0, END + BEYOND, Easing.out(Easing.cubic)),
  });
  const cam = camAt(frame);
  const speed = cam.z - camAt(frame - 1).z;
  const logo = place(cam, VP, { x: 0, y: 0, z: END + BEYOND });
  const flash = 1 - clamp(Math.abs(cam.z - END) / 700, 0, 1);
  const out = clamp((cam.z - END) / BEYOND, 0, 1);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <Corridor
        cam={cam}
        vp={VP}
        width={width}
        height={height}
        speed={speed}
        zMax={END}
        glow={1 - 0.45 * out}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at ${VP.x}px ${VP.y}px, ${alpha(colors.accent, 0.5 * flash)}, ${alpha(colors.accent, 0.16 * flash)} 60%, transparent 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: logo.x,
          top: logo.y,
          translate: "-50% -50%",
          scale: logo.s,
          opacity: ramp(logo.s, 0.2, 0.42, 0, 1, (v) => v),
        }}
      >
        <Logo fontSize={150} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: VP.y + 126,
          textAlign: "center",
          fontFamily: fonts.text,
          fontWeight: 500,
          fontSize: 40,
          color: colors.ink,
          opacity: ramp(frame, FLY + 2, FLY + 16),
          translate: `0px ${(1 - ramp(frame, FLY + 2, FLY + 20)) * 24}px`,
        }}
      >
        {scene.text}
      </div>
      <AbsoluteFill
        style={{
          backgroundColor: "#000",
          opacity: ramp(frame, total - 16, total - 1, 0, 1, (v) => v),
        }}
      />
      <Sfx name="whoosh" at={0} volume={0.3} />
    </AbsoluteFill>
  );
};
