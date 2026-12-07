import { useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { ramp } from "../../motion";
import { useTheme } from "../../project";
import type { SceneProps, StatsScene } from "../../types";
import { depth, mix, type Pose, project } from "./iso";
import { Floor, Plane, Stage, Swap, SWAP } from "./parts";

const TILE = 250;
const STEP = 20;

const formatCount = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const alpha = (value: number) =>
  Math.round(Math.min(Math.max(value, 0), 1) * 255)
    .toString(16)
    .padStart(2, "0");

/** Цифри: показники ростуть стосами плит в ізометрії, число їде вгору разом із верхньою плитою. */
export const Stats: React.FC<SceneProps<StatsScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const life = frame / total;
  const count = scene.stats.length;
  const spacing = count > 1 ? Math.min(520, 1100 / (count - 1)) : 0;
  const pose: Pose = {
    cx: 960,
    cy: 716,
    s: mix(0.92, 1, life),
    ax: 58,
    az: mix(-46, -16, life),
    px: 0,
    py: 0,
  };
  const largest = Math.max(1, ...scene.stats.map((stat) => stat.value ?? 0));
  const away = ramp(frame, total - SWAP.outFrom, total - SWAP.outTo);

  const stacks = scene.stats
    .map((stat, index) => {
      // Степінь менша за одиницю: менший показник лишається помітним стосом, але різницю видно одразу.
      const slabs =
        stat.value === undefined
          ? 4
          : Math.round(3 + 11 * Math.pow(stat.value / largest, 0.4));
      const start = SWAP.inFrom + 1 + index * 7;
      const x = (index - (count - 1) / 2) * spacing;
      return {
        stat,
        index,
        slabs,
        start,
        end: start + slabs * 2 + 12,
        x,
        order: depth(pose, x, 0),
      };
    })
    .sort((a, b) => a.order - b.order);
  const width = (count - 1) * spacing + TILE + 160;
  const perRow = Math.ceil(
    scene.chips.length / (scene.chips.length > 4 ? 2 : 1),
  );
  const chipRows = scene.chips.reduce<string[][]>((rows, chip, index) => {
    if (index % perRow === 0) rows.push([]);
    rows[rows.length - 1]?.push(chip);
    return rows;
  }, []);

  return (
    <Stage>
      <Floor pose={pose} />
      <Swap pose={pose} total={total} enter={false}>
        <Plane
          pose={pose}
          x={-width / 2}
          y={TILE / 2 + 46}
          w={width}
          h={12}
          opacity={0.7 * ramp(frame, SWAP.inFrom, SWAP.inFrom + 18)}
          style={{
            borderLeft: `2px solid ${colors.accent}`,
            borderRight: `2px solid ${colors.accent}`,
            background: `linear-gradient(${colors.accent}, ${colors.accent}) 0 50% / 100% 2px no-repeat`,
          }}
        />
        {stacks.map((stack) => (
          <Plane
            key={`shadow-${stack.index}`}
            pose={pose}
            x={stack.x - TILE / 2}
            y={-TILE / 2}
            w={TILE}
            h={TILE}
            opacity={0.7 * ramp(frame, stack.start, stack.start + 14)}
            style={{
              background: "rgba(0,0,0,0.85)",
              filter: "blur(30px)",
              borderRadius: 40,
            }}
          />
        ))}
        {stacks.map((stack) =>
          Array.from({ length: stack.slabs }, (_, slab) => {
            const appear = ramp(
              frame,
              stack.start + slab * 2,
              stack.start + slab * 2 + 12,
            );
            const top = slab === stack.slabs - 1;
            const ruler = top && stack.stat.value === undefined;
            const shade = 0.35 + (0.65 * slab) / Math.max(stack.slabs - 1, 1);
            const breathe =
              slab *
              2.2 *
              Math.sin(frame / 13 + stack.index * 1.9) *
              ramp(frame, stack.end, stack.end + 20);
            const pulse = 0.5 + 0.5 * Math.sin(frame / 9 + stack.index * 2.1);
            return (
              <Plane
                key={`${stack.index}-${slab}`}
                pose={pose}
                x={stack.x - TILE / 2}
                y={-TILE / 2}
                z={slab * STEP + breathe + (1 - appear) * 190}
                w={TILE}
                h={TILE}
                opacity={appear}
                style={{
                  borderRadius: 34,
                  background: ruler
                    ? `repeating-linear-gradient(90deg, ${colors.accent} 0 3px, transparent 3px 25px) 0 100% / 100% 30% no-repeat, repeating-linear-gradient(90deg, ${colors.accent}88 0 2px, transparent 2px 125px) 0 100% / 100% 56% no-repeat, ${colors.card}`
                    : top
                      ? `linear-gradient(135deg, ${colors.accent}, ${colors.accent}b0)`
                      : colors.card,
                  boxShadow: ruler
                    ? `0 0 ${40 + 30 * pulse}px ${colors.accent}55, inset 0 0 0 3px ${colors.accent}`
                    : top
                      ? `0 0 ${50 + 40 * pulse}px ${colors.accent}77, inset 0 0 0 2px ${colors.ink}55`
                      : `inset 0 0 0 2px ${colors.accent}${alpha(shade * 0.55)}, inset 0 0 40px rgba(0,0,0,${0.6 - shade * 0.5})`,
                }}
              />
            );
          }),
        )}
      </Swap>
      {scene.stats.map((stat, index) => {
        const stack = stacks.filter((item) => item.index === index)[0];
        if (!stack) return null;
        const grown = ramp(
          frame,
          stack.start + 6,
          stack.end - 4,
          0,
          1,
          (t) => t,
        );
        const at = project(pose, stack.x, 0, stack.slabs * STEP * grown);
        const shown =
          stat.value === undefined
            ? stat.text
            : formatCount(Math.round(stat.value * grown));
        const appear = ramp(frame, stack.start + 4, stack.start + 18);
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: at.x,
              top: at.y - 172 * pose.s - away * 60,
              translate: "-50% -100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              opacity: appear * (1 - away),
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                fontFamily: fonts.head,
                fontWeight: 600,
                fontSize: 76,
                lineHeight: 1,
                letterSpacing: "-0.04em",
                color: colors.accent,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {shown}
            </span>
            <span
              style={{
                fontFamily: fonts.text,
                fontWeight: 500,
                fontSize: 30,
                color: colors.ink,
              }}
            >
              {stat.label}
            </span>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 96,
          top: 92,
          display: "flex",
          alignItems: "center",
          gap: 20,
          opacity: 1 - away,
        }}
      >
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 30,
            color: colors.accent,
            opacity: ramp(frame, 6, 18),
          }}
        >
          {scene.index}
        </span>
        <span
          style={{
            width: 72,
            height: 3,
            background: colors.accent,
            transformOrigin: "0 50%",
            scale: `${ramp(frame, 7, 24)} 1`,
          }}
        />
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 64,
            letterSpacing: "-0.035em",
            color: colors.ink,
            opacity: ramp(frame, 8, 22),
            translate: `${(1 - ramp(frame, 8, 28)) * -40}px 0px`,
          }}
        >
          {scene.title}
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          right: 96,
          bottom: 92,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 14,
          opacity: 1 - away,
        }}
      >
        {chipRows.map((chips, line) => (
          <div key={line} style={{ display: "flex", gap: 14 }}>
            {chips.map((chip, index) => (
              <Chip
                key={chip}
                from={Math.round(total * 0.36) + (line * perRow + index) * 4}
                fontSize={25}
              >
                {chip}
              </Chip>
            ))}
          </div>
        ))}
      </div>
      <Sfx name="whoosh" at={8} volume={0.25} />
    </Stage>
  );
};
