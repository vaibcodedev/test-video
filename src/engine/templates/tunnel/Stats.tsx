import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, EASE_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { SceneProps, StatsScene } from "../../types";
import { Corridor } from "./Corridor";
import { Caption, SAFE } from "./parts";
import { type Cam, camFor, clamp, F, lerpCam, place, type Pt } from "./space";

const VP: Pt = { x: 960, y: 470 };
const SIGN = { w: 780, h: 400 };
const GAP = 900;
const ENTER = 18;
const GLIDE = 16;

// Вузький нерозривний пробіл між розрядами: «1 058».
const formatCount = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Цифри на табличках уздовж стін коридору: камера зупиняється біля кожної, число дораховується. */
export const Stats: React.FC<SceneProps<StatsScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { width, height } = useProject();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const count = Math.max(scene.stats.length, 1);
  const slot = (total - ENTER - 8) / count;
  const arrive = (index: number) => Math.round(ENTER + index * slot);
  const side = (index: number) => (index % 2 === 0 ? -1 : 1);
  const spot = (index: number) => ({
    x: side(index) * 460,
    y: 0,
    z: index * GAP,
  });
  const stop = (index: number): Cam =>
    camFor(spot(index), { x: VP.x + side(index) * 270, y: VP.y }, 1, VP);

  const camAt = (at: number): Cam => {
    const first = stop(0);
    let cam = lerpCam(
      { ...first, z: first.z - 1500 },
      first,
      ramp(at, 0, ENTER, 0, 1, EASE_OUT),
    );
    for (let index = 1; index < count; index++)
      cam = lerpCam(
        cam,
        stop(index),
        ramp(at, arrive(index) - GLIDE, arrive(index), 0, 1, EASE_IN_OUT),
      );
    return cam;
  };
  const cam = camAt(frame);
  const speed = cam.z - camAt(frame - 1).z;

  const signs = scene.stats
    .map((stat, index) => ({ stat, index, on: place(cam, VP, spot(index)) }))
    .filter(({ on }) => on.dz > -F * 0.6)
    .reverse();

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <Corridor cam={cam} vp={VP} width={width} height={height} speed={speed} />
      {signs.map(({ stat, index, on }) => {
        const from = arrive(index) - 8;
        const shown =
          stat.value === undefined
            ? stat.text
            : formatCount(
                Math.round(ramp(frame, from, from + 28, 0, stat.value)),
              );
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: SIGN.w,
              height: SIGN.h,
              boxSizing: "border-box",
              padding: "44px 52px",
              borderRadius: 30,
              background: `linear-gradient(160deg, ${colors.card}f2, ${colors.page}f2)`,
              border: `2px solid ${colors.accent}`,
              boxShadow: `0 0 60px -10px ${colors.accent}88, inset 0 0 50px -20px ${colors.accent}66, 0 40px 90px -30px rgba(0,0,0,0.9)`,
              transformOrigin: "0 0",
              transform: `translate(${on.x - (SIGN.w / 2) * on.s}px, ${on.y - (SIGN.h / 2) * on.s}px) scale(${on.s})`,
              opacity: 1 - ramp(on.s, 1.08, 1.8, 0, 1, (v) => v),
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                fontFamily: fonts.head,
                fontWeight: 500,
                fontSize: 24,
                letterSpacing: "0.08em",
                color: colors.muted,
              }}
            >
              {String(index + 1).padStart(2, "0")} /{" "}
              {String(count).padStart(2, "0")}
            </span>
            <span
              style={{
                fontFamily: fonts.head,
                fontWeight: 600,
                fontSize: 108,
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
                fontSize: 40,
                color: colors.ink,
              }}
            >
              {stat.label}
            </span>
            <div
              style={{
                position: "absolute",
                inset: -2,
                borderRadius: 30,
                background: "#000",
                // Табличка попереду тьмяна, доки камера до неї не дійшла.
                opacity: clamp(on.dz / GAP, 0, 1) * 0.55,
              }}
            />
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: SAFE.l + 40,
          top: SAFE.t + 8,
          opacity: ramp(frame, 6, 20),
        }}
      >
        <Caption index={scene.index} title={scene.title} size={44} />
      </div>
      <div
        style={{
          position: "absolute",
          left: SAFE.l + 40,
          right: width - SAFE.r + 40,
          bottom: height - SAFE.b,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 14,
        }}
      >
        {scene.chips.map((chip, index) => (
          <Chip key={chip} from={ENTER + 6 + index * 8} fontSize={26}>
            {chip}
          </Chip>
        ))}
      </div>
      <Sfx name="whoosh" at={0} volume={0.26} />
      {scene.stats.map((_stat, index) =>
        index > 0 ? (
          <Sfx
            key={index}
            name="whoosh"
            at={arrive(index) - GLIDE}
            volume={0.2}
          />
        ) : null,
      )}
    </AbsoluteFill>
  );
};
