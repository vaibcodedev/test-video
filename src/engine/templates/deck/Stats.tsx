import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { ramp } from "../../motion";
import { useTheme } from "../../project";
import type { SceneProps, StatsScene } from "../../types";
import { CardBack, deal, Felt, flightTransform, type Pt, Table } from "./parts";

const W = 440;
const H = 500;
const TOP = 236;
const STACK: Pt = { x: 1800, y: 1066 };
const DEAL_FROM = 12;
const DEAL_STEP = 9;
const DEAL_LEN = 22;
const TILT = [-2.2, 1.2, -1.4, 2];

// Вузький нерозривний пробіл між розрядами: «1 058».
const formatCount = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Цифри: три картки здають на стіл, на кожній дораховується свій показник. */
export const Stats: React.FC<SceneProps<StatsScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const count = scene.stats.length;
  const gap = count > 1 ? Math.min(W + 60, (1500 - W) / (count - 1)) : 0;
  const title = ramp(frame, 2, 18);

  return (
    <AbsoluteFill>
      <Felt />
      <Table deck={STACK} fan={false} />
      <div
        style={{
          position: "absolute",
          left: 190,
          top: 96,
          display: "flex",
          alignItems: "baseline",
          gap: 22,
          opacity: title,
          translate: `0px ${(1 - title) * 20}px`,
        }}
      >
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 34,
            color: colors.accent,
          }}
        >
          {scene.index}
        </span>
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 68,
            lineHeight: 1,
            letterSpacing: "-0.03em",
            color: colors.ink,
          }}
        >
          {scene.title}
        </span>
      </div>
      {scene.stats.map((stat, index) => {
        const c = {
          x: 960 + (index - (count - 1) / 2) * gap,
          y: TOP + H / 2,
        };
        const from = DEAL_FROM + index * DEAL_STEP;
        const land = from + DEAL_LEN;
        const flight = deal(
          (frame - from) / DEAL_LEN,
          STACK,
          c,
          0.42,
          TILT[index % TILT.length],
        );
        const final =
          stat.value === undefined
            ? (stat.text ?? "")
            : formatCount(stat.value);
        const shown =
          stat.value === undefined
            ? final
            : formatCount(
                Math.round(ramp(frame, land - 4, land + 30, 0, stat.value)),
              );
        const size = Math.min(
          104,
          (W - 80) / (Math.max(final.length, 1) * 0.7),
        );
        const rank = String(index + 1).padStart(2, "0");
        const corner = (flipped: boolean) => (
          <div
            style={{
              position: "absolute",
              ...(flipped ? { right: 30, bottom: 26 } : { left: 30, top: 26 }),
              rotate: flipped ? "180deg" : undefined,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              style={{
                fontFamily: fonts.head,
                fontWeight: 600,
                fontSize: 26,
                lineHeight: 1,
                color: colors.accent,
              }}
            >
              {rank}
            </span>
            <span
              style={{
                width: 12,
                height: 12,
                rotate: "45deg",
                background: colors.accent,
              }}
            />
          </div>
        );
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: c.x - W / 2,
              top: c.y - H / 2,
              width: W,
              height: H,
              transform: flightTransform(flight),
              opacity: flight.opacity,
              borderRadius: 30,
              boxShadow: "0 50px 100px -30px rgba(0,0,0,0.95)",
            }}
          >
            {flight.back ? (
              <CardBack logo={34} radius={30} />
            ) : (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 30,
                  background: `linear-gradient(165deg, ${colors.chip}, ${colors.card} 55%)`,
                  boxShadow: `inset 0 0 0 1px ${colors.ink}30, inset 0 0 0 9px ${colors.card}, inset 0 0 0 10px ${colors.accent}55`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 26,
                  padding: "0 40px",
                }}
              >
                {corner(false)}
                {corner(true)}
                <span
                  style={{
                    fontFamily: fonts.head,
                    fontWeight: 600,
                    fontSize: size,
                    lineHeight: 1,
                    letterSpacing: "-0.04em",
                    color: colors.accent,
                    fontVariantNumeric: "tabular-nums",
                    whiteSpace: "nowrap",
                  }}
                >
                  {shown}
                </span>
                <span
                  style={{
                    fontFamily: fonts.text,
                    fontWeight: 500,
                    fontSize: 32,
                    lineHeight: 1.2,
                    textAlign: "center",
                    color: colors.ink,
                  }}
                >
                  {stat.label}
                </span>
              </div>
            )}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 250,
          width: 1420,
          top: 800,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 14,
        }}
      >
        {scene.chips.map((chip, index) => (
          <Chip key={chip} from={66 + index * 3} fontSize={26}>
            {chip}
          </Chip>
        ))}
      </div>
      {scene.stats.map((_, index) => (
        <Sfx
          key={index}
          name="whoosh"
          at={DEAL_FROM + index * DEAL_STEP}
          volume={0.2}
        />
      ))}
    </AbsoluteFill>
  );
};
