import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { IntroScene, SceneProps } from "../../types";
import { CardBack, Felt, flipAt, Mini, useWall } from "./parts";

export const FAN = {
  pivot: { x: 960, y: 1650 },
  r: 1250,
  spread: 78,
  w: 430,
  h: 270,
  max: 13,
};

export const fanAngle = (index: number, count: number) =>
  count > 1 ? (index / (count - 1) - 0.5) * FAN.spread : 0;

/** Вступ: колоду розкладають стрічкою, хвиля перевертає картки обличчям — це екрани сайту; потім логотип. */
export const Intro: React.FC<SceneProps<IntroScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { Logo } = useProject();
  const { colors, fonts } = useTheme();
  const cards = useWall().slice(0, FAN.max);
  const count = cards.length;
  const dim = ramp(frame, 44, 62, 0, 1, EASE_IN_OUT);

  return (
    <AbsoluteFill>
      <Felt light={{ x: 50, y: 36 }} />
      <AbsoluteFill style={{ filter: `brightness(${1 - 0.42 * dim})` }}>
        {cards.map((card, index) => {
          const start = -FAN.spread / 2;
          const out = ramp(frame, 3 + index * 0.8, 25 + index * 0.8);
          const flip = ramp(
            frame,
            22 + index * 1.6,
            33 + index * 1.6,
            0,
            1,
            EASE_IN_OUT,
          );
          const { back, angle } = flipAt(flip);
          const deg =
            start +
            (fanAngle(index, count) - start) * out +
            Math.sin(frame / 30 + index * 0.5) * 0.45;
          const a = (deg * Math.PI) / 180;
          const r = FAN.r + Math.sin(Math.PI * flip) * 46;
          return (
            <div
              key={index}
              style={{
                position: "absolute",
                left: FAN.pivot.x + r * Math.sin(a) - FAN.w / 2,
                top: FAN.pivot.y - r * Math.cos(a) - FAN.h / 2,
                width: FAN.w,
                height: FAN.h,
                transform: `rotate(${deg}deg) perspective(1400px) rotateY(${angle}deg)`,
                opacity: ramp(frame, 0, 6),
                borderRadius: 18,
                boxShadow: "0 26px 60px -18px rgba(0,0,0,0.9)",
              }}
            >
              {back ? (
                <CardBack logo={26} radius={18} />
              ) : (
                <Mini
                  shot={card.shot}
                  offsetY={card.offsetY}
                  w={FAN.w}
                  h={FAN.h}
                  radius={18}
                  rim={6}
                />
              )}
            </div>
          );
        })}
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 160,
          top: 500,
          width: 1600,
          height: 560,
          background: `radial-gradient(closest-side, ${colors.page}f2 30%, ${colors.page}b0 62%, transparent)`,
          opacity: dim,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 628,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 30,
        }}
      >
        <Logo fontSize={128} progress={ramp(frame, 46, 78, 0, 1, (t) => t)} />
        <span
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 42,
            lineHeight: 1.1,
            color: `${colors.ink}d9`,
            opacity: ramp(frame, 62, 76),
            translate: `0px ${(1 - ramp(frame, 62, 80)) * 20}px`,
          }}
        >
          {scene.subtitle}
        </span>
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
            <Chip key={chip} from={70 + index * 4} fontSize={28}>
              {chip}
            </Chip>
          ))}
        </div>
      </div>
      <Sfx name="whoosh" at={3} volume={0.3} />
      <Sfx name="switch" at={24} volume={0.25} />
    </AbsoluteFill>
  );
};
