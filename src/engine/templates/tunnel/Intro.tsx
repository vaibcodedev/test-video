import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { IntroScene, SceneProps } from "../../types";
import { Corridor } from "./Corridor";
import { Screen, useWall } from "./Screens";
import { type Cam, clamp, F, place, type Pt } from "./space";

const VP: Pt = { x: 960, y: 450 };
const GAP = 520;
const FLY = 64;
const PUSH = 15;
const FLIGHT = Easing.bezier(0.3, 0, 0.2, 1);

// Екрани висять по черзі в чотирьох кутах перерізу: камера летить між ними, жоден не закриває шлях.
const CORNERS: readonly (readonly [number, number])[] = [
  [-640, -170],
  [620, 150],
  [-600, 200],
  [640, -190],
];

/** Вступ: швидкий проліт між екранами сайту до логотипа в кінці тунелю. */
export const Intro: React.FC<SceneProps<IntroScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { Logo, width, height } = useProject();
  const { colors, fonts } = useTheme();
  const wall = useWall();
  const total = scene.durationInFrames;
  const logoZ = Math.max(wall.length - 1, 0) * GAP + 1300;

  const camAt = (at: number): Cam => ({
    x: 0,
    y: 0,
    z:
      ramp(at, 0, FLY, -1000, logoZ, FLIGHT) +
      320 * ramp(at, total - PUSH, total, 0, 1, Easing.in(Easing.quad)),
  });
  const cam = camAt(frame);
  const speed = cam.z - camAt(frame - 1).z;
  const logo = place(cam, VP, { x: 0, y: 0, z: logoZ });
  const leave = ramp(frame, total - PUSH, total - 5, 0, 1, (v) => v);

  const screens = wall
    .map((item, index) => {
      const corner = CORNERS[index % CORNERS.length] ?? [0, 0];
      return {
        item,
        index,
        on: place(cam, VP, { x: corner[0], y: corner[1], z: index * GAP }),
      };
    })
    .filter(({ on }) => on.dz > -F * 0.6 && on.s < 2)
    .reverse();

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <Corridor cam={cam} vp={VP} width={width} height={height} speed={speed} />
      {screens.map(({ item, index, on }) => (
        <Screen
          key={index}
          item={item}
          x={on.x}
          y={on.y}
          s={on.s}
          opacity={
            ramp(on.dz, 3800, 5200, 1, 0, (v) => v) *
            (1 - ramp(on.s, 1.15, 2, 0, 1, (v) => v))
          }
          dim={clamp(on.dz / 3200, 0, 1) * 0.6}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: logo.x,
          top: logo.y,
          translate: "-50% -50%",
          scale: logo.s,
          opacity: ramp(logo.s, 0.12, 0.3, 0, 1, (v) => v),
          padding: "70px 150px",
          // Темна підкладка: рамки й рейки коридору не перетинають літери.
          background: `radial-gradient(ellipse at center, ${colors.page}e6 0%, ${colors.page}99 45%, transparent 70%)`,
        }}
      >
        <Logo
          fontSize={128}
          progress={ramp(frame, FLY - 22, FLY + 10, 0, 1, (v) => v)}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: VP.y + 118,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 34,
          opacity: 1 - leave,
        }}
      >
        <div
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 40,
            color: colors.ink,
            opacity: ramp(frame, FLY + 2, FLY + 16),
            translate: `0px ${(1 - ramp(frame, FLY + 2, FLY + 20)) * 24}px`,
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
          }}
        >
          {scene.chips.map((chip, index) => (
            <Chip key={chip} from={FLY + 8 + index * 4} fontSize={28}>
              {chip}
            </Chip>
          ))}
        </div>
      </div>
      <Sfx name="whoosh" at={2} volume={0.32} />
    </AbsoluteFill>
  );
};
