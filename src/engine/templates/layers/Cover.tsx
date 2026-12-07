import { AbsoluteFill } from "remotion";

import {
  COVER_VIEW,
  CoverScreen,
  coverTitleSize,
  useCoverLoop,
  useCoverPage,
} from "../../cover";
import { useProject, useTheme } from "../../project";
import { corners, type Pose, project, type Pt } from "./iso";
import { Floor, Plane } from "./parts";

const LIFT = { target: 130, header: 250 };
const MARGIN = 80;
const OFF = 64;

const midpoint = (a: Pt, b: Pt): Pt => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

/** Картка-прев'ю: головна сторінка, розібрана на шари над креслярською сіткою, з розмірними лініями. */
export const Cover: React.FC = () => {
  const t = useCoverLoop();
  const { card, Logo } = useProject();
  const { colors, fonts } = useTheme();
  const { shot, header, target } = useCoverPage();

  const explode = 0.82 + 0.18 * Math.sin(t);
  const pose: Pose = {
    cx: 975,
    cy: 625,
    s: 0.58,
    ax: 57,
    az: -36 + 2.4 * Math.sin(t),
    px: COVER_VIEW.w / 2,
    py: COVER_VIEW.h / 2,
  };
  const layers = [
    { rect: target, z: LIFT.target * explode, label: LIFT.target },
    { rect: header, z: LIFT.header * explode, label: LIFT.header },
  ];

  const { w, h } = COVER_VIEW;
  const at = (x: number, y: number) => project(pose, x, y);
  const dims = [
    {
      from: at(0, h + OFF),
      to: at(w, h + OFF),
      marks: [
        [at(0, h + OFF - 16), at(0, h + OFF + 16)],
        [at(w, h + OFF - 16), at(w, h + OFF + 16)],
        [at(0, h), at(0, h + OFF)],
        [at(w, h), at(w, h + OFF)],
      ] as const,
      label: `${shot?.width ?? w}`,
      shift: { x: -34, y: 26 },
    },
    {
      from: at(w + OFF, 0),
      to: at(w + OFF, h),
      marks: [
        [at(w + OFF - 16, 0), at(w + OFF + 16, 0)],
        [at(w + OFF - 16, h), at(w + OFF + 16, h)],
        [at(w, 0), at(w + OFF, 0)],
        [at(w, h), at(w + OFF, h)],
      ] as const,
      label: `${Math.round(((shot?.width ?? w) * h) / w)}`,
      shift: { x: 36, y: 22 },
    },
  ];
  const note: React.CSSProperties = {
    position: "absolute",
    fontFamily: fonts.text,
    fontWeight: 600,
    fontSize: 19,
    letterSpacing: "0.08em",
    color: colors.accent,
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  };

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <Floor pose={pose} />

      <Plane
        pose={pose}
        x={-30}
        y={-10}
        w={w + 60}
        h={h + 60}
        opacity={0.6}
        style={{
          background: "rgba(0,0,0,0.85)",
          filter: "blur(40px)",
          borderRadius: 60,
        }}
      />
      <Plane
        pose={pose}
        x={0}
        y={0}
        w={w}
        h={h}
        style={{
          overflow: "hidden",
          borderRadius: 26,
          boxShadow: `0 0 0 1.5px ${colors.accent}66`,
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
              borderRadius: index === 0 ? 14 : 0,
              background: `rgba(0,0,0,${0.62 * explode})`,
              boxShadow: `inset 0 0 0 1.5px ${colors.accent}66`,
            }}
          />
        ))}
      </Plane>

      <svg
        viewBox="0 0 1600 1000"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        {layers.map((layer, index) => {
          const top = corners(pose, layer.rect, layer.z);
          const base = corners(pose, layer.rect, 0);
          return top.map((from, corner) => {
            const to = base[corner] ?? from;
            return (
              <line
                key={`${index}-${corner}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={colors.accent}
                strokeWidth={1.5}
                strokeDasharray="5 6"
                opacity={0.8}
              />
            );
          });
        })}
        {dims.map((dim, index) => (
          <g key={index} stroke={colors.accent} strokeWidth={1.5}>
            <line x1={dim.from.x} y1={dim.from.y} x2={dim.to.x} y2={dim.to.y} />
            {dim.marks.map(([a, b], line) => (
              <line
                key={line}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                opacity={line < 2 ? 1 : 0.45}
              />
            ))}
          </g>
        ))}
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
            boxShadow: `0 0 0 1.5px ${colors.accent}aa, 0 0 46px ${colors.accent}33`,
          }}
        >
          <CoverScreen shot={shot} offsetY={0} rect={layer.rect} />
        </Plane>
      ))}

      {layers.map((layer, index) => {
        const corner = corners(pose, layer.rect, layer.z).reduce((a, b) =>
          b.x < a.x ? b : a,
        );
        return (
          <span
            key={index}
            style={{
              ...note,
              left: corner.x - 18,
              top: corner.y,
              translate: "-100% -50%",
            }}
          >
            {`z+${layer.label}`}
          </span>
        );
      })}
      {dims.map((dim, index) => {
        const middle = midpoint(dim.from, dim.to);
        return (
          <span
            key={index}
            style={{
              ...note,
              left: middle.x + dim.shift.x,
              top: middle.y + dim.shift.y,
              translate: "-50% -50%",
            }}
          >
            {dim.label}
          </span>
        );
      })}

      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 48% at 12% 10%, ${colors.page} 0%, ${colors.page}cc 45%, transparent 100%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: MARGIN,
          top: MARGIN,
          width: 880,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontFamily: fonts.text,
            fontWeight: 600,
            fontSize: 20,
            letterSpacing: "0.14em",
            color: colors.accent,
          }}
        >
          <span>01</span>
          <span style={{ width: 56, height: 2, background: colors.accent }} />
          <span>{`${layers.length + 1} × Z`}</span>
        </div>
        <div
          style={{
            marginTop: 22,
            fontFamily: fonts.head,
            fontWeight: 700,
            fontSize: coverTitleSize(card.title, 860, 104),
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
            marginTop: 22,
            maxWidth: 540,
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 30,
            lineHeight: 1.25,
            color: colors.muted,
          }}
        >
          {card.subtitle}
        </div>
        <div
          style={{
            marginTop: 28,
            maxWidth: 500,
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          {card.tags.map((tag) => (
            <span
              key={tag}
              style={{
                fontFamily: fonts.text,
                fontWeight: 600,
                fontSize: 20,
                lineHeight: 1,
                letterSpacing: "0.04em",
                color: colors.ink,
                padding: "10px 14px",
                border: `1.5px dashed ${colors.accent}aa`,
                background: `${colors.page}cc`,
                whiteSpace: "nowrap",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", right: MARGIN, bottom: MARGIN }}>
        <Logo fontSize={40} />
      </div>
    </AbsoluteFill>
  );
};
