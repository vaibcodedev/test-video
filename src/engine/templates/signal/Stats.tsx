import { useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { ramp } from "../../motion";
import { useTheme } from "../../project";
import type { SceneProps, StatsScene } from "../../types";
import { Atmosphere, glass, Network, Stage, TopHeading } from "./parts";
import { type Cam, mix } from "./space";

const PANEL = { w: 500, h: 310 };
const COUNT_FRAMES = 36;

const formatCount = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Цифри: панелі висять у глибині вигнутою стіною, числа дораховуються від нуля. */
export const Stats: React.FC<SceneProps<StatsScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const life = frame / total;
  const count = scene.stats.length;
  const spacing = count > 1 ? Math.min(550, 1270 / (count - 1)) : 0;
  const size = count > 1 ? Math.min(1, spacing / 520) : 1;
  const cam: Cam = {
    x: mix(140, -140, life),
    y: 0,
    z: -200,
    yaw: mix(0.1, -0.1, life),
    pitch: 0,
    cx: 960,
    cy: 540,
  };

  return (
    <Stage>
      <Atmosphere y={56} strength={0.9} />
      <Network cam={cam} time={frame / 24} opacity={0.4} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          perspective: 1900,
          perspectiveOrigin: "50% 54%",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 960,
            top: 580,
            transformStyle: "preserve-3d",
            transform: `rotateY(${mix(-7, 7, life)}deg) rotateX(3deg)`,
          }}
        >
          {scene.stats.map((stat, index) => {
            const offset = index - (count - 1) / 2;
            const from = 12 + index * 9;
            const enter = ramp(frame, from, from + 26);
            const grown = ramp(
              frame,
              from + 10,
              from + 10 + COUNT_FRAMES,
              0,
              1,
              (t) => 1 - (1 - t) ** 3,
            );
            const x = offset * spacing;
            const y =
              (index % 2 ? 28 : -28) +
              11 * Math.sin(frame / 26 + index * 1.9) +
              (1 - enter) * 140;
            const z = -Math.abs(offset) * 150 - (1 - enter) * 600;
            return (
              <div
                key={index}
                style={{
                  position: "absolute",
                  left: -PANEL.w / 2,
                  top: -PANEL.h / 2,
                  width: PANEL.w,
                  minHeight: PANEL.h,
                  boxSizing: "border-box",
                  transform: `translate3d(${x}px, ${y}px, ${z}px) rotateY(${-offset * 13}deg) scale(${size})`,
                  opacity: ramp(frame, from, from + 12),
                  padding: "44px 44px 40px",
                  borderRadius: 38,
                  display: "flex",
                  flexDirection: "column",
                  gap: 20,
                  ...glass(colors, 0.35 + 0.45 * (1 - grown) * enter),
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.head,
                    fontWeight: 600,
                    fontSize: 104,
                    lineHeight: 1,
                    letterSpacing: "-0.04em",
                    color: colors.accent,
                    fontVariantNumeric: "tabular-nums",
                    whiteSpace: "nowrap",
                  }}
                >
                  {stat.value === undefined
                    ? stat.text
                    : formatCount(Math.round(stat.value * grown))}
                </span>
                <span
                  style={{
                    height: 4,
                    borderRadius: 2,
                    background: colors.chip,
                    overflow: "hidden",
                    display: "flex",
                  }}
                >
                  <span
                    style={{
                      width: `${grown * 100}%`,
                      background: colors.accent,
                      boxShadow: `0 0 14px ${colors.accent}`,
                    }}
                  />
                </span>
                <span
                  style={{
                    fontFamily: fonts.text,
                    fontWeight: 500,
                    fontSize: 36,
                    lineHeight: 1.2,
                    color: colors.ink,
                  }}
                >
                  {stat.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <TopHeading index={scene.index} title={scene.title} />
      <div
        style={{
          position: "absolute",
          left: 112,
          right: 112,
          bottom: 96,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 14,
        }}
      >
        {scene.chips.map((chip, index) => (
          <Chip
            key={chip}
            from={Math.round(total * 0.38) + index * 4}
            fontSize={30}
          >
            {chip}
          </Chip>
        ))}
      </div>
      <Sfx name="whoosh" at={8} volume={0.25} />
    </Stage>
  );
};
