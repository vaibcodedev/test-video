import { useTheme } from "../../project";
import { alpha, type Cam, clamp, depthScale, F, type Pt } from "./space";

export const SPACING = 250;
const FAR = 6500;
const NEAR_SCALE = 2.4;
/** Кожна третя рамка яскрава: ритм, за яким око читає швидкість. */
const STRONG = 3;

type CorridorProps = {
  readonly cam: Cam;
  readonly vp: Pt;
  readonly width: number;
  readonly height: number;
  /** Зсув камери вздовж осі за кадр: від нього рамки й лампи витягуються в смуги. */
  readonly speed?: number;
  /** Половина ширини й висоти перерізу коридору. */
  readonly half?: { a: number; b: number };
  /** Кінець тунелю: далі рамок немає, у прорізі світло. */
  readonly zMax?: number;
  readonly glow?: number;
};

const RAILS: readonly (readonly [number, number, number])[] = [
  [-1, -1, 0.5],
  [1, -1, 0.5],
  [-1, 1, 0.5],
  [1, 1, 0.5],
  [-0.42, 1, 0.24],
  [0.42, 1, 0.24],
  [-0.42, -1, 0.24],
  [0.42, -1, 0.24],
];

/** Темний коридор зі світлових рамок і рейок, що сходяться до горизонту. */
export const Corridor: React.FC<CorridorProps> = ({
  cam,
  vp,
  width,
  height,
  speed = 0,
  half = { a: 1040, b: 600 },
  zMax,
  glow = 1,
}) => {
  const { colors } = useTheme();
  const accent = colors.accent;
  const endDz = zMax === undefined ? FAR : zMax - cam.z;
  const open = endDz > -F * 0.5;
  const farDz = clamp(endDz, 0, FAR);
  const sFar = depthScale(farDz);
  const at = (x: number, y: number, s: number) => ({
    x: vp.x + (x - cam.x) * s,
    y: vp.y + (y - cam.y) * s,
  });
  const horizon = at(0, 0, sFar);
  const fog = (dz: number) => clamp(1 - dz / FAR, 0, 1) ** 1.6;
  const fast = Math.abs(speed) > 10;

  const frames: React.ReactNode[] = [];
  if (open) {
    const first = Math.ceil((cam.z - F * 0.55) / SPACING);
    const last = Math.floor((cam.z + farDz) / SPACING);
    for (let k = last; k >= first; k--) {
      const strong = ((k % STRONG) + STRONG) % STRONG === 0;
      for (let ghost = fast ? 3 : 0; ghost >= 0; ghost--) {
        const dz = k * SPACING - cam.z + speed * ghost * 0.45;
        if (dz <= -F * 0.55) continue;
        const s = depthScale(dz);
        const c = at(0, 0, s);
        const near = 1 - clamp((s - 1.5) / 0.7, 0, 1);
        const opacity =
          (strong ? 0.95 : 0.55) * fog(dz) * near * (ghost ? 0.3 / ghost : 1);
        if (opacity < 0.01) continue;
        frames.push(
          <div
            key={`${k}-${ghost}`}
            style={{
              position: "absolute",
              left: c.x - half.a * s,
              top: c.y - half.b * s,
              width: half.a * 2 * s,
              height: half.b * 2 * s,
              boxSizing: "border-box",
              border: `${Math.max(1, (strong ? 4 : 2.5) * s)}px solid ${accent}`,
              borderRadius: 30 * s,
              opacity,
              boxShadow:
                strong && !ghost
                  ? `0 0 ${46 * s}px ${accent}8c, inset 0 0 ${46 * s}px ${accent}59`
                  : undefined,
            }}
          />,
        );
      }
    }
  }

  const lamps: React.ReactNode[] = [];
  if (open) {
    const step = SPACING / 2;
    const first = Math.ceil((cam.z - F * 0.5) / step);
    const last = Math.floor((cam.z + farDz) / step);
    const stretch = 70 + Math.abs(speed) * 1.6;
    for (let k = last; k >= first; k--) {
      const dz = k * step - cam.z;
      const s0 = depthScale(dz);
      const s1 = depthScale(dz + stretch);
      for (const side of [-0.42, 0.42]) {
        const p0 = at(side * half.a, -half.b, s0);
        const p1 = at(side * half.a, -half.b, s1);
        lamps.push(
          <line
            key={`${k}-${side}`}
            x1={p0.x}
            y1={p0.y}
            x2={p1.x}
            y2={p1.y}
            stroke={colors.ink}
            strokeWidth={Math.max(1, 5 * s0)}
            strokeLinecap="round"
            opacity={0.85 * fog(dz) * (1 - clamp((s0 - 1.5) / 0.7, 0, 1))}
          />,
        );
      }
    }
  }

  const sEnd = depthScale(Math.max(endDz, -F * 0.5));
  const portal = zMax !== undefined && open ? at(0, 0, sEnd) : undefined;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width,
        height,
        overflow: "hidden",
        backgroundColor: colors.page,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(rgba(0,0,0,0.62), rgba(0,0,0,0.3) 46%, rgba(0,0,0,0.7))",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at ${horizon.x}px ${horizon.y}px, ${alpha(accent, 0.62 * glow)} 0px, ${alpha(accent, 0.2 * glow)} 120px, ${alpha(accent, 0.06 * glow)} 330px, transparent 620px)`,
        }}
      />
      {portal ? (
        <div
          style={{
            position: "absolute",
            left: portal.x - half.a * sEnd,
            top: portal.y - half.b * sEnd,
            width: half.a * 2 * sEnd,
            height: half.b * 2 * sEnd,
            boxSizing: "border-box",
            borderRadius: 30 * sEnd,
            border: `${Math.max(2, 5 * sEnd)}px solid ${accent}`,
            background: `radial-gradient(ellipse at center, ${alpha(accent, 0.55)}, ${alpha(accent, 0.16)} 70%)`,
            boxShadow: `0 0 ${140 * sEnd + 30}px ${alpha(accent, 0.7)}`,
          }}
        />
      ) : null}
      {open ? (
        <svg
          width={width}
          height={height}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          {RAILS.map(([x, y, strength]) => {
            const near = at(x * half.a, y * half.b, NEAR_SCALE);
            const mid = at(x * half.a, y * half.b, Math.max(0.45, sFar));
            const far = at(x * half.a, y * half.b, sFar);
            return (
              <g key={`${x}-${y}`} stroke={accent} strokeWidth={1.6}>
                <line
                  x1={near.x}
                  y1={near.y}
                  x2={mid.x}
                  y2={mid.y}
                  opacity={strength * 0.75}
                />
                <line
                  x1={mid.x}
                  y1={mid.y}
                  x2={far.x}
                  y2={far.y}
                  opacity={strength * 0.4}
                />
              </g>
            );
          })}
          {lamps}
        </svg>
      ) : null}
      {frames}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at ${vp.x}px ${vp.y}px, transparent 38%, rgba(0,0,0,0.58) 100%)`,
        }}
      />
    </div>
  );
};
