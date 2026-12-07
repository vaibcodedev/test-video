import { AbsoluteFill, useCurrentFrame } from "remotion";

import { useProject, useTheme } from "../../project";
import { COVER_FRAMES } from "../../types";
import { CardBack, Felt, Mini, useWall } from "./parts";

const CARD = { w: 620, h: 390 };
const PIVOT = { x: 1190, y: 1500 };
const R = 1150;
const HAND = 5;

/** Картка-прев'ю: рука з п'яти екранів сайту віялом над сукном, унизу — назва роботи; віяло ледь «дихає». */
export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { card, Logo } = useProject();
  const { colors, fonts } = useTheme();
  const phase = (2 * Math.PI * frame) / COVER_FRAMES;
  const hand = useWall().slice(0, HAND);
  const count = hand.length;

  return (
    <AbsoluteFill>
      <Felt light={{ x: 66, y: 34 }} />
      {hand.map((item, index) => {
        const mid = (count - 1) / 2;
        const deg =
          (index - mid) * (11 + 0.5 * Math.sin(phase)) +
          0.5 * Math.sin(phase + index * 1.1);
        const a = (deg * Math.PI) / 180;
        const r = R + 14 * Math.sin(phase + index * 1.25);
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: PIVOT.x + r * Math.sin(a) - CARD.w / 2,
              top: PIVOT.y - r * Math.cos(a) - CARD.h / 2,
              width: CARD.w,
              height: CARD.h,
              rotate: `${deg}deg`,
              borderRadius: 24,
              boxShadow:
                "-30px 30px 70px -24px rgba(0,0,0,0.95), 0 0 0 1px rgba(0,0,0,0.4)",
            }}
          >
            <Mini
              shot={item.shot}
              offsetY={item.offsetY}
              w={CARD.w}
              h={CARD.h}
              radius={24}
              rim={8}
            />
          </div>
        );
      })}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, transparent 44%, ${colors.page}e6 68%, ${colors.page} 100%), linear-gradient(90deg, ${colors.page}cc 0%, transparent 46%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 1250,
          top: 770,
          width: 400,
          height: 252,
          rotate: `${-12 + Math.sin(phase) * 0.6}deg`,
        }}
      >
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              inset: 0,
              translate: `${-index * 3}px ${-index * 4}px`,
              borderRadius: 18,
              boxShadow: "0 14px 30px -10px rgba(0,0,0,0.85)",
            }}
          >
            <CardBack logo={index === 3 ? 30 : 0} radius={18} />
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 90, top: 90 }}>
        <Logo fontSize={40} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 90,
          bottom: 90,
          width: 1100,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 26,
        }}
      >
        <span
          style={{
            width: 96,
            height: 6,
            borderRadius: 3,
            background: colors.accent,
          }}
        />
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 700,
            fontSize: 124,
            lineHeight: 0.98,
            letterSpacing: "-0.04em",
            color: colors.ink,
          }}
        >
          {card.title}
        </span>
        <span
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 36,
            lineHeight: 1.2,
            color: `${colors.ink}cc`,
          }}
        >
          {card.subtitle}
        </span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {card.tags.map((tag) => (
            <span
              key={tag}
              style={{
                fontFamily: fonts.text,
                fontWeight: 600,
                fontSize: 24,
                lineHeight: 1,
                color: colors.ink,
                padding: "0.6em 1em",
                borderRadius: 999,
                background: colors.card,
                boxShadow: `inset 0 0 0 1px ${colors.ink}33`,
                whiteSpace: "nowrap",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
