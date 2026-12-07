import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useTheme } from "../../project";
import type { OutroScene, SceneProps } from "../../types";
import { FAN, fanAngle } from "./Intro";
import { CardBack, Felt, Mini, useWall } from "./parts";
import { mix } from "./plan";

const TOP = { w: 640, h: 400, x: 960, y: 392 };

/** Фінал: віяло екранів збирається в одну колоду, зверху лягає сорочка з логотипом; далі — у чорне. */
export const Outro: React.FC<SceneProps<OutroScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const cards = useWall().slice(0, FAN.max);
  const count = cards.length;
  const total = scene.durationInFrames;
  const drop = ramp(frame, 24, 40);
  const text = ramp(frame, 44, 60);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Felt light={{ x: 50, y: 38 }} />
      {cards.map((card, index) => {
        const t = ramp(frame, 3 + index, 24 + index, 0, 1, EASE_IN_OUT);
        const deg = fanAngle(index, count);
        const a = (deg * Math.PI) / 180;
        const x = mix(
          FAN.pivot.x + FAN.r * Math.sin(a),
          TOP.x - (count - index) * 1.5,
          t,
        );
        const y = mix(
          FAN.pivot.y - FAN.r * Math.cos(a),
          TOP.y + (count - index) * 2,
          t,
        );
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: x - FAN.w / 2,
              top: y - FAN.h / 2,
              width: FAN.w,
              height: FAN.h,
              rotate: `${mix(deg, -4 + ((index * 5) % 7) - 3, t)}deg`,
              scale: mix(1, TOP.w / FAN.w, t),
              borderRadius: 18,
              boxShadow: "0 26px 60px -18px rgba(0,0,0,0.9)",
              filter: `brightness(${1 - 0.35 * t})`,
            }}
          >
            <Mini
              shot={card.shot}
              offsetY={card.offsetY}
              w={FAN.w}
              h={FAN.h}
              radius={18}
              rim={6}
            />
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: TOP.x - TOP.w / 2,
          top: TOP.y - TOP.h / 2,
          width: TOP.w,
          height: TOP.h,
          rotate: `${-4 + (1 - drop) * 10}deg`,
          scale: 1 + (1 - drop) * 0.35,
          translate: `${(1 - drop) * 260}px ${(1 - drop) * 180}px`,
          opacity: ramp(frame, 24, 30),
          borderRadius: 26,
          boxShadow: "0 50px 110px -30px rgba(0,0,0,0.95)",
        }}
      >
        <CardBack
          logo={58}
          radius={26}
          progress={ramp(frame, 34, 62, 0, 1, (t) => t)}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 160,
          right: 160,
          top: 716,
          textAlign: "center",
          fontFamily: fonts.head,
          fontWeight: 500,
          fontSize: 44,
          lineHeight: 1.2,
          letterSpacing: "-0.02em",
          color: colors.ink,
          opacity: text,
          translate: `0px ${(1 - text) * 22}px`,
        }}
      >
        {scene.text}
      </div>
      <AbsoluteFill
        style={{
          backgroundColor: "#000",
          opacity: ramp(frame, total - 16, total - 2, 0, 1, (t) => t),
        }}
      />
      <Sfx name="whoosh" at={3} volume={0.28} />
      <Sfx name="switch" at={36} volume={0.3} />
    </AbsoluteFill>
  );
};
