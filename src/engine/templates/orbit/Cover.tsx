import { AbsoluteFill } from "remotion";

import {
  COVER_VIEW,
  CoverScreen,
  coverTitleSize,
  useCoverLoop,
  useCoverPage,
  useCoverWall,
} from "../../cover";
import { useProject, useTheme } from "../../project";
import { corners, mix, type Pose, project } from "./iso";
import { Plane } from "./parts";

const LIFT = { target: 150, header: 300 };
const MARGIN = 80;
const FIELD = 5200;
const RINGS = [640, 860, 1080, 1300, 1520, 1780, 2060, 2360];
const SPOKES = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);
const MINI = { w: 420, h: 262, ring: 1080 };
const MINI_ANGLES = [-152, -93, -31];
const RAD = Math.PI / 180;

/** Картка-прев'ю: стос шарів головної сторінки серед орбітальних кілець, камера погойдується довкола. */
export const Cover: React.FC = () => {
  const t = useCoverLoop();
  const { card, Logo } = useProject();
  const { colors, fonts } = useTheme();
  const { shot, header, target } = useCoverPage();
  const minis = useCoverWall(MINI_ANGLES.length + 1).slice(1);

  const pose: Pose = {
    cx: 1040,
    cy: 440,
    s: 0.5,
    ax: 57 - 2.5 * Math.cos(t),
    az: -34 + 8 * Math.sin(t),
    px: COVER_VIEW.w / 2,
    py: COVER_VIEW.h / 2,
  };
  const explode = 0.86 + 0.14 * Math.sin(t + 1);
  const layers = [
    { rect: target, z: LIFT.target * explode },
    { rect: header, z: LIFT.header * explode },
  ];
  const centre = project(pose, pose.px, pose.py);
  const half = FIELD / 2;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 46% 56% at ${centre.x / 16}% ${centre.y / 10}%, ${colors.accent}33 0%, ${colors.accent}10 45%, transparent 75%)`,
        }}
      />
      <Plane
        pose={pose}
        x={pose.px - half}
        y={pose.py - half}
        w={FIELD}
        h={FIELD}
      >
        <svg
          width={FIELD}
          height={FIELD}
          viewBox={`${-half} ${-half} ${FIELD} ${FIELD}`}
          fill="none"
        >
          {SPOKES.map((angle, index) => (
            <line
              key={index}
              x1={Math.cos(angle) * 640}
              y1={Math.sin(angle) * 640}
              x2={Math.cos(angle) * half}
              y2={Math.sin(angle) * half}
              stroke={
                index % 6 === 0 ? `${colors.accent}30` : `${colors.ink}0d`
              }
              strokeWidth={index % 6 === 0 ? 2 : 1.5}
            />
          ))}
          {RINGS.map((r, index) => {
            const major = index % 3 === 1;
            const count = 4 + index;
            // За цикл супутник проходить рівно до місця сусіда, а штрихи — на один крок: шов непомітний.
            const turn = ((index % 2 ? -1 : 1) * t) / count;
            return (
              <g key={r}>
                <circle
                  r={r}
                  stroke={major ? `${colors.accent}88` : `${colors.ink}26`}
                  strokeWidth={major ? 2.5 : 1.5}
                  strokeDasharray={index % 3 === 2 ? "3 16" : undefined}
                />
                {major ? (
                  <circle
                    r={r + 16}
                    stroke={`${colors.accent}70`}
                    strokeWidth={22}
                    strokeDasharray={`2.5 ${(2 * Math.PI * (r + 16)) / 120 - 2.5}`}
                    transform={`rotate(${(3 * t) / (2 * Math.PI)})`}
                  />
                ) : null}
                {index % 3 !== 2
                  ? Array.from({ length: count }, (_, sat) => {
                      const angle = (2 * Math.PI * sat) / count + turn + index;
                      return (
                        <g
                          key={sat}
                          transform={`translate(${Math.cos(angle) * r} ${Math.sin(angle) * r})`}
                        >
                          <circle r={22} fill={`${colors.accent}26`} />
                          <circle r={7} fill={colors.accent} />
                        </g>
                      );
                    })
                  : null}
              </g>
            );
          })}
        </svg>
      </Plane>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 84% 84% at 56% 46%, transparent 36%, ${colors.page}a6 74%, ${colors.page} 100%)`,
        }}
      />

      {minis.map((source, index) => {
        const angle =
          ((MINI_ANGLES[index] ?? 0) + 3 * Math.sin(t + index)) * RAD;
        const x = pose.px + Math.cos(angle) * MINI.ring - MINI.w / 2;
        const y = pose.py + Math.sin(angle) * MINI.ring - MINI.h / 2;
        const z = 90 + 26 * Math.sin(t + index * 2.1);
        const foot = project(pose, x + MINI.w / 2, y + MINI.h / 2, 0);
        const top = project(pose, x + MINI.w / 2, y + MINI.h / 2, z);
        return (
          <div key={index}>
            <svg
              viewBox="0 0 1600 1000"
              style={{ position: "absolute", inset: 0, overflow: "visible" }}
            >
              <line
                x1={foot.x}
                y1={foot.y}
                x2={top.x}
                y2={top.y}
                stroke={colors.accent}
                strokeDasharray="2 7"
                opacity={0.7}
              />
            </svg>
            <Plane
              pose={pose}
              x={x}
              y={y}
              z={z}
              w={MINI.w}
              h={MINI.h}
              opacity={0.82}
              style={{
                overflow: "hidden",
                borderRadius: 18,
                boxShadow: `0 0 0 1.5px ${colors.accent}77, 0 0 40px rgba(0,0,0,0.6)`,
              }}
            >
              <div
                style={{
                  transformOrigin: "0 0",
                  scale: MINI.w / COVER_VIEW.w,
                }}
              >
                <CoverScreen {...source} />
              </div>
            </Plane>
          </div>
        );
      })}

      <Plane
        pose={pose}
        x={-20}
        y={0}
        w={COVER_VIEW.w + 40}
        h={COVER_VIEW.h + 50}
        z={-60}
        opacity={0.55}
        style={{
          background: "rgba(0,0,0,0.85)",
          filter: "blur(44px)",
          borderRadius: 60,
        }}
      />
      <Plane
        pose={pose}
        x={0}
        y={0}
        w={COVER_VIEW.w}
        h={COVER_VIEW.h}
        style={{
          overflow: "hidden",
          borderRadius: 26,
          boxShadow: `0 0 0 1.5px ${colors.accent}88, 0 0 80px ${colors.accent}2e`,
        }}
      >
        <CoverScreen shot={shot} offsetY={0} />
        {layers.map((layer, index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: layer.rect.x,
              top: layer.rect.y,
              width: layer.rect.w,
              height: layer.rect.h,
              background: `rgba(0,0,0,${0.55 * explode})`,
            }}
          />
        ))}
      </Plane>

      <svg
        viewBox="0 0 1600 1000"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        {layers.map((layer, index) => {
          const ghosts = Math.max(2, Math.round(layer.z / 45));
          const top = corners(pose, layer.rect, layer.z);
          const base = corners(pose, layer.rect, 0);
          return (
            <g key={index}>
              {Array.from({ length: ghosts }, (_, step) => (
                <polygon
                  key={step}
                  points={corners(
                    pose,
                    layer.rect,
                    mix(0, layer.z, step / ghosts),
                  )
                    .map((pt) => `${pt.x},${pt.y}`)
                    .join(" ")}
                  fill={step === 0 ? `${colors.accent}10` : "none"}
                  stroke={colors.accent}
                  strokeWidth={1.5}
                  opacity={0.16 + (0.44 * step) / ghosts}
                />
              ))}
              {top.map((from, corner) => {
                const to = base[corner] ?? from;
                return (
                  <line
                    key={corner}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={colors.accent}
                    strokeDasharray="2 7"
                    opacity={0.6}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
      {layers.map((layer, index) => (
        <Plane
          key={index}
          pose={pose}
          x={layer.rect.x}
          y={layer.rect.y}
          z={layer.z}
          w={layer.rect.w}
          h={layer.rect.h}
          style={{
            overflow: "hidden",
            borderRadius: index === 0 ? 14 : "26px 26px 0 0",
            boxShadow: `0 0 0 1.5px ${colors.accent}, 0 0 50px ${colors.accent}44`,
          }}
        >
          <CoverScreen shot={shot} offsetY={0} rect={layer.rect} />
        </Plane>
      ))}

      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 66% 46% at 14% 92%, ${colors.page} 0%, ${colors.page}d9 50%, transparent 100%)`,
        }}
      />
      <div style={{ position: "absolute", left: MARGIN, top: MARGIN }}>
        <Logo fontSize={38} />
      </div>
      <div
        style={{
          position: "absolute",
          left: MARGIN,
          bottom: MARGIN,
          width: 860,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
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
                letterSpacing: "0.06em",
                color: colors.accent,
                padding: "9px 15px 9px 11px",
                borderRadius: 999,
                background: `${colors.page}cc`,
                boxShadow: `inset 0 0 0 1px ${colors.accent}66`,
                whiteSpace: "nowrap",
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  border: `1.5px solid ${colors.accent}`,
                  boxShadow: `0 0 10px ${colors.accent}`,
                }}
              />
              {tag}
            </span>
          ))}
        </div>
        <div
          style={{
            marginTop: 22,
            fontFamily: fonts.head,
            fontWeight: 700,
            fontSize: coverTitleSize(card.title, 820, 100),
            lineHeight: 1.04,
            letterSpacing: "-0.04em",
            color: colors.ink,
            textWrap: "balance",
          }}
        >
          {card.title}
        </div>
        <div
          style={{
            marginTop: 16,
            maxWidth: 780,
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 29,
            lineHeight: 1.25,
            color: colors.muted,
          }}
        >
          {card.subtitle}
        </div>
      </div>
    </AbsoluteFill>
  );
};
