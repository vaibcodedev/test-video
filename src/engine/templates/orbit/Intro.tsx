import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { IntroScene, SceneProps, Shot } from "../../types";
import { depth, mix, type Pose } from "./iso";
import { Crop, Floor, Plane, Stage, Swap, SWAP } from "./parts";

const CARD = { w: 620, h: 388 };
const GAP = 76;
const COLUMNS = 4;

/** Вступ: колода екранів сайту розкладається по підлозі, над нею збирається логотип. */
export const Intro: React.FC<SceneProps<IntroScene>> = ({ scene }) => {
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
    .filter((item): item is { shot: Shot; offsetY: number } => !!item.shot);
  const rows = Math.max(1, Math.ceil(wall.length / COLUMNS));
  const open = ramp(frame, 4, 38, 0, 1, EASE_IN_OUT);
  const pose: Pose = {
    cx: 960,
    cy: mix(640, 590, open),
    s: mix(0.9, 0.6, open) + 0.08 * life,
    ax: 57,
    az: mix(-46, -18, life),
    px: 0,
    py: 0,
  };
  const gather = total - SWAP.outFrom - 16;

  const cards = wall
    .map((item, index) => {
      const column = index % COLUMNS;
      const line = Math.floor(index / COLUMNS);
      const gx = (column - (COLUMNS - 1) / 2) * (CARD.w + GAP) - CARD.w / 2;
      const gy = (line - (rows - 1) / 2) * (CARD.h + GAP) - CARD.h / 2;
      const deal =
        ramp(frame, 5 + index * 1.5, 31 + index * 1.5, 0, 1, EASE_IN_OUT) *
        (1 -
          ramp(
            frame,
            gather + (wall.length - index) * 0.6,
            total - SWAP.outFrom + 6,
            0,
            1,
            EASE_IN_OUT,
          ));
      const rise = ramp(frame, 0, 12);
      const zDeck = index * 54 * rise;
      const zGrid =
        50 + ((index * 5) % 4) * 60 + 16 * Math.sin(frame / 22 + index * 1.7);
      const x = mix(-CARD.w / 2, gx, deal);
      const y = mix(-CARD.h / 2, gy, deal);
      const z = mix(zDeck, zGrid, deal);
      return {
        ...item,
        index,
        x,
        y,
        z,
        deal,
        opacity: ramp(frame, index * 0.4, index * 0.4 + 5),
        order: depth(pose, x + CARD.w / 2, y + CARD.h / 2, z),
      };
    })
    .sort((a, b) => a.order - b.order);

  const leave = ramp(frame, total - SWAP.outFrom - 6, total - SWAP.outTo - 2);
  const chipsFrom = Math.min(52, Math.round(total * 0.5));

  return (
    <Stage>
      <Floor pose={pose} />
      <Swap pose={pose} total={total} enter={false}>
        {cards.map((card) => (
          <Plane
            key={`shadow-${card.index}`}
            pose={pose}
            x={card.x}
            y={card.y}
            w={CARD.w}
            h={CARD.h}
            opacity={card.opacity * card.deal * 0.55}
            style={{
              background: "rgba(0,0,0,0.8)",
              filter: "blur(28px)",
              borderRadius: 30,
            }}
          />
        ))}
        {cards.map((card) => (
          <Plane
            key={card.index}
            pose={pose}
            x={card.x}
            y={card.y}
            z={card.z}
            w={CARD.w}
            h={CARD.h}
            opacity={card.opacity}
            style={{
              borderRadius: 22,
              overflow: "hidden",
              boxShadow: `0 0 0 1.5px ${colors.accent}77, 0 0 50px rgba(0,0,0,0.6)`,
            }}
          >
            <Crop
              shot={card.shot}
              src={{
                x: 0,
                y: card.offsetY,
                w: card.shot.width,
                h: (card.shot.width * CARD.h) / CARD.w,
              }}
              scale={CARD.w / card.shot.width}
            />
          </Plane>
        ))}
      </Swap>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 40% 31% at 50% 43%, ${colors.page}f5 0%, ${colors.page}e0 55%, transparent 100%)`,
          opacity: ramp(frame, 24, 40) * (1 - leave),
        }}
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 34,
          paddingBottom: 110,
          opacity: 1 - leave,
          translate: `0px ${-leave * 40}px`,
        }}
      >
        <div style={{ opacity: ramp(frame, 20, 28) }}>
          <Logo fontSize={128} progress={ramp(frame, 22, 56, 0, 1, (t) => t)} />
        </div>
        <div
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 40,
            color: colors.ink,
            opacity: ramp(frame, 42, 58),
            translate: `0px ${(1 - ramp(frame, 42, 62)) * 24}px`,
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
            marginTop: 10,
          }}
        >
          {scene.chips.map((chip, index) => (
            <Chip key={chip} from={chipsFrom + index * 5} fontSize={28}>
              {chip}
            </Chip>
          ))}
        </div>
      </AbsoluteFill>
      <Sfx name="whoosh" at={6} volume={0.3} />
    </Stage>
  );
};
