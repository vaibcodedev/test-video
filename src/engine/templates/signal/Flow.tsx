import { useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp, track } from "../../motion";
import { useTheme } from "../../project";
import type { FlowScene, SceneProps } from "../../types";
import { Atmosphere, glass, Network, Stage, TopHeading } from "./parts";
import { type Cam, clamp, FOCAL, mix, type Vec, view } from "./space";

const GAP = 400;
const CARD_WIDTH = 440;
const NODE = 78;
const START = 26;
const TAIL = 64;
const SAMPLES = 14;

/** Схема: імпульс біжить ланцюгом вузлів у просторі, лінії малюються за ним, камера їде слідом. */
export const Flow: React.FC<SceneProps<FlowScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const life = frame / total;
  const count = scene.steps.length;
  const segment = (total - START - TAIL) / Math.max(count, 1);

  const nodes = scene.steps.map((step, index) => ({
    step,
    index,
    up: index % 2 === 0,
    lit: START + index * segment,
    at: {
      x: (index - (count - 1) / 2) * GAP,
      y: index % 2 === 0 ? -95 : 95,
      z: index % 2 === 0 ? -90 : 150,
    } as Vec,
  }));
  const first = nodes[0];
  const last = nodes[count - 1];

  const keys: [number, number][] = first ? [[0, first.at.x - 140]] : [[0, 0]];
  nodes.forEach((node) => {
    keys.push([node.lit, node.at.x]);
    if (node.index < count - 1)
      keys.push([node.lit + segment * 0.5, node.at.x]);
  });
  const wideFrom = total - TAIL + 18;
  keys.push([wideFrom, last?.at.x ?? 0], [total - 12, 0]);
  const focus = track(frame, keys);
  const wide = ramp(frame, wideFrom, total - 12, 0, 1, EASE_IN_OUT);
  const fit = Math.min(1, 800 / (((count - 1) * GAP + CARD_WIDTH) / 2));
  const cam: Cam = {
    x: focus,
    y: 0,
    z: -FOCAL * (1 / fit - 1) * wide,
    yaw: mix(-0.2, 0.16, life) * (1 - wide),
    pitch: 0,
    cx: 960,
    cy: 650,
  };

  const links = [
    ...(first
      ? [
          {
            a: {
              x: first.at.x - 760,
              y: first.at.y + 150,
              z: first.at.z + 420,
            },
            b: first.at,
            from: 4,
            to: START,
          },
        ]
      : []),
    ...nodes.slice(0, -1).map((node, index) => ({
      a: node.at,
      b: (nodes[index + 1] ?? node).at,
      from: node.lit + segment * 0.5,
      to: node.lit + segment,
    })),
  ].map((link) => {
    const drawn = ramp(frame, link.from, link.to, 0, 1, EASE_IN_OUT);
    const point = (t: number) =>
      view(cam, {
        x: mix(link.a.x, link.b.x, t),
        y: mix(link.a.y, link.b.y, t),
        z: mix(link.a.z, link.b.z, t),
      });
    const path = (until: number) =>
      Array.from({ length: SAMPLES + 1 }, (_, step) =>
        point((step / SAMPLES) * until),
      )
        .map(
          (p, step) => `${step ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`,
        )
        .join(" ");
    return { drawn, ghost: path(1), line: path(drawn), head: point(drawn) };
  });

  return (
    <Stage>
      <Atmosphere y={60} strength={0.8} />
      <Network
        cam={{ ...cam, x: focus * 0.5, z: cam.z - 250 }}
        time={frame / 24}
        opacity={0.4}
      />
      <svg
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
        fill="none"
      >
        {links.map((link, index) => (
          <g key={index}>
            <path
              d={link.ghost}
              stroke={`${colors.ink}30`}
              strokeWidth={2}
              strokeDasharray="4 12"
              strokeLinecap="round"
            />
            {link.drawn > 0 ? (
              <>
                <path
                  d={link.line}
                  stroke={`${colors.accent}40`}
                  strokeWidth={14}
                  strokeLinecap="round"
                />
                <path
                  d={link.line}
                  stroke={colors.accent}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              </>
            ) : null}
            {link.drawn > 0 && link.drawn < 1 ? (
              <>
                <circle
                  cx={link.head.x}
                  cy={link.head.y}
                  r={34 * link.head.k}
                  fill={`${colors.accent}33`}
                />
                <circle
                  cx={link.head.x}
                  cy={link.head.y}
                  r={16 * link.head.k}
                  fill={`${colors.accent}77`}
                />
                <circle
                  cx={link.head.x}
                  cy={link.head.y}
                  r={8 * link.head.k}
                  fill={colors.ink}
                />
              </>
            ) : null}
          </g>
        ))}
      </svg>
      {nodes.map((node) => {
        const seen = view(cam, node.at);
        if (seen.k === 0) return null;
        const lit = ramp(frame, node.lit, node.lit + 10);
        const burst = ramp(frame, node.lit, node.lit + 28, 0, 1, (t) => t);
        const shown = ramp(frame, node.lit + 4, node.lit + 22);
        const far = clamp((Math.abs(node.at.x - focus) - 560) / 500);
        const dim = mix(mix(1, 0.3, far), 1, wide);
        const label = mix(
          1 - clamp((Math.abs(node.at.x - focus) - 450) / 330),
          1,
          wide,
        );
        const side = node.up ? -1 : 1;
        const size = NODE * seen.k;
        return (
          <div
            key={node.index}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: Math.round(seen.k * 100),
            }}
          >
            {burst > 0 && burst < 1 ? (
              <div
                style={{
                  position: "absolute",
                  left: seen.x,
                  top: seen.y,
                  width: size * (1 + 2.6 * burst),
                  height: size * (1 + 2.6 * burst),
                  translate: "-50% -50%",
                  borderRadius: "50%",
                  border: `2px solid ${colors.accent}`,
                  opacity: (1 - burst) * 0.9,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left: seen.x,
                top: seen.y,
                width: size,
                height: size,
                translate: "-50% -50%",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background:
                  lit > 0.5
                    ? `radial-gradient(circle at 35% 30%, ${colors.ink}, ${colors.accent} 55%)`
                    : colors.card,
                boxShadow: `inset 0 0 0 2px ${colors.accent}${lit > 0.5 ? "ff" : "66"}, 0 0 ${70 * lit * seen.k}px ${colors.accent}${lit > 0.5 ? "cc" : "00"}`,
                color: lit > 0.5 ? colors.onAccent : colors.muted,
                fontFamily: fonts.head,
                fontWeight: 700,
                fontSize: 30 * seen.k,
                opacity: mix(0.55, 1, lit) * dim * ramp(frame, 0, 12),
                scale: 1 + 0.18 * Math.sin(Math.PI * clamp(burst * 2.2)),
              }}
            >
              {node.index + 1}
            </div>
            <div
              style={{
                position: "absolute",
                left: seen.x - CARD_WIDTH / 2,
                top: seen.y,
                width: CARD_WIDTH,
                transformOrigin: node.up ? "50% 100%" : "50% 0%",
                transform: `translateY(${node.up ? "-100%" : "0%"}) translateY(${side * (58 * seen.k + (1 - shown) * 30)}px) scale(${seen.k})`,
                opacity: shown * label,
                padding: "24px 28px 28px",
                borderRadius: 28,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                ...glass(
                  colors,
                  lit * (1 - ramp(frame, node.lit + 30, node.lit + 60)) * 0.8,
                ),
              }}
            >
              <span
                style={{
                  fontFamily: fonts.head,
                  fontWeight: 600,
                  fontSize: 34,
                  lineHeight: 1.12,
                  letterSpacing: "-0.03em",
                  color: colors.ink,
                }}
              >
                {node.step.title}
              </span>
              <span
                style={{
                  fontFamily: fonts.text,
                  fontWeight: 500,
                  fontSize: 30,
                  lineHeight: 1.26,
                  color: colors.muted,
                }}
              >
                {node.step.text}
              </span>
            </div>
          </div>
        );
      })}
      <TopHeading index={scene.index} title={scene.title} text={scene.text} />
      {nodes.map((node) => (
        <Sfx
          key={node.index}
          name="switch"
          at={Math.round(node.lit)}
          volume={0.2}
        />
      ))}
    </Stage>
  );
};
