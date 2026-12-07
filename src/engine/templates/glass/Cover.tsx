import { AbsoluteFill, random, useCurrentFrame } from "remotion";

import {
  COVER_VIEW,
  CoverScreen,
  coverTitleSize,
  useCoverLoop,
  useCoverWall,
} from "../../cover";
import { useProject, useTheme } from "../../project";
import { COVER_FRAMES } from "../../types";
import { basis, type Pose } from "./iso";
import { Plane, Sheen } from "./parts";

const PANES = 5;
const STEP = 165;
const MARGIN = 80;

const DUST = Array.from({ length: 34 }, (_, i) => ({
  x: random(`cover-dust-x-${i}`) * 1600,
  y: random(`cover-dust-y-${i}`) * 1000,
  r: 1 + random(`cover-dust-r-${i}`) * 2.2,
  phase: random(`cover-dust-p-${i}`) * 6.28,
}));

/** Картка-прев'ю: вежа скляних пластин з екранами сайту, смуга світла й відбиття в підлозі. */
export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useCoverLoop();
  const { card, Logo } = useProject();
  const { colors, fonts } = useTheme();
  const wall = useCoverWall(PANES);

  const pose: Pose = {
    cx: 800,
    cy: 506,
    s: 0.52,
    ax: 58,
    az: -5 + 2.2 * Math.sin(t),
    px: COVER_VIEW.w / 2,
    py: COVER_VIEW.h / 2,
  };
  const m = basis(pose);
  const floorY = pose.cy + (COVER_VIEW.h / 2) * m.d + 44;
  const sweep = frame / COVER_FRAMES;
  // На початку й наприкінці циклу смуга світла стоїть за краєм пластини, тому шва не видно.
  const beam = (level: number) =>
    Math.min(1, Math.max(0, sweep * (1.2 + 0.08 * level) - 0.1 - 0.02 * level));

  // Найголовніший екран лягає на верхню пластину: саме її видно цілком.
  const panes = wall
    .map((source, index) => ({
      source,
      level: PANES - 1 - index,
    }))
    .sort((a, b) => a.level - b.level)
    .map((pane) => ({
      ...pane,
      z: pane.level * STEP + 9 * Math.sin(t + pane.level * 1.1),
    }));

  const tower = (mirror: boolean) =>
    panes.map((pane) => (
      <Plane
        key={pane.level}
        pose={pose}
        x={0}
        y={0}
        z={pane.z}
        w={COVER_VIEW.w}
        h={COVER_VIEW.h}
        style={{
          borderRadius: 30,
          overflow: "hidden",
          background: colors.card,
          boxShadow: mirror
            ? undefined
            : `0 0 0 1px ${colors.ink}30, 0 50px 90px -10px rgba(0,0,0,0.75), 0 0 70px ${colors.accent}1f`,
        }}
      >
        <CoverScreen
          {...pane.source}
          style={{ opacity: pane.level === PANES - 1 ? 1 : 0.9 }}
        />
        {mirror ? null : (
          <>
            <Sheen at={beam(pane.level)} opacity={1} radius={30} />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `linear-gradient(105deg, transparent ${beam(pane.level) * 150 - 31}%, ${colors.ink}4d ${beam(pane.level) * 150 - 25}%, transparent ${beam(pane.level) * 150 - 19}%)`,
              }}
            />
          </>
        )}
      </Plane>
    ));

  const long = card.title.length > 16;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${colors.page} 0%, ${colors.card} 58%, ${colors.page} 100%)`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 55% at 50% 0%, ${colors.accent}18 0%, transparent 70%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 800 - 640,
          top: floorY - 210,
          width: 1280,
          height: 420,
          borderRadius: "50%",
          background: `radial-gradient(ellipse at center, ${colors.accent}80 0%, ${colors.accent}2a 40%, transparent 70%)`,
          filter: "blur(60px)",
          opacity: 0.75 + 0.2 * Math.sin(t),
        }}
      />

      <AbsoluteFill
        style={{
          transformOrigin: `0px ${floorY}px`,
          transform: "scaleY(-1)",
          opacity: 0.42,
          filter: "blur(4px)",
          maskImage: `linear-gradient(180deg, transparent ${(floorY - 290) / 10}%, #000 ${floorY / 10}%)`,
        }}
      >
        {tower(true)}
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: floorY,
          width: 1600,
          height: 1.5,
          background: `linear-gradient(90deg, transparent 6%, ${colors.ink}70 50%, transparent 94%)`,
        }}
      />

      {tower(false)}

      {DUST.map((dot, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: dot.x + 12 * Math.sin(t + dot.phase),
            top: dot.y + 16 * Math.cos(t + dot.phase * 1.7),
            width: dot.r * 2,
            height: dot.r * 2,
            borderRadius: "50%",
            background: i % 4 === 0 ? colors.accent : colors.ink,
            opacity: 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t + dot.phase)),
          }}
        />
      ))}

      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, transparent ${floorY / 10 - 2}%, ${colors.page}73 ${floorY / 10 + 12}%, ${colors.page}cc 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 85% 80% at 50% 50%, transparent 50%, rgba(0,0,0,0.5) 100%)",
        }}
      />

      <div style={{ position: "absolute", left: MARGIN, top: MARGIN }}>
        <Logo fontSize={36} />
      </div>
      <div
        style={{
          position: "absolute",
          left: MARGIN,
          right: MARGIN,
          bottom: MARGIN,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <div
          style={{
            maxWidth: 1300,
            fontFamily: fonts.head,
            fontWeight: 700,
            fontSize: coverTitleSize(card.title, 1300, long ? 62 : 94),
            lineHeight: 1.06,
            letterSpacing: "-0.04em",
            textWrap: "balance",
            color: "transparent",
            backgroundImage: `linear-gradient(180deg, ${colors.ink} 30%, ${colors.ink}a6 100%)`,
            backgroundClip: "text",
            WebkitBackgroundClip: "text",
            filter: `drop-shadow(0 0 40px ${colors.accent}55)`,
          }}
        >
          {card.title}
        </div>
        <div
          style={{
            marginTop: 12,
            maxWidth: 1100,
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 28,
            lineHeight: 1.25,
            color: `${colors.ink}c7`,
          }}
        >
          {card.subtitle}
        </div>
        <div
          style={{
            marginTop: 22,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 12,
          }}
        >
          {card.tags.map((tag) => (
            <span
              key={tag}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                fontFamily: fonts.text,
                fontWeight: 600,
                fontSize: 19,
                lineHeight: 1,
                color: colors.ink,
                padding: "10px 16px 10px 12px",
                borderRadius: 999,
                background: `linear-gradient(145deg, ${colors.ink}26, ${colors.ink}0a), ${colors.card}99`,
                backdropFilter: "blur(14px) saturate(1.4)",
                boxShadow: `inset 0 0 0 1px ${colors.ink}30, inset 0 1px 0 ${colors.ink}55`,
                whiteSpace: "nowrap",
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: colors.accent,
                  boxShadow: `0 0 10px ${colors.accent}`,
                }}
              />
              {tag}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
