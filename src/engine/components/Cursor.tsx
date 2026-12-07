import { interpolate, useCurrentFrame } from "remotion";

import { CLAMP, EASE_IN_OUT, ramp } from "../motion";
import { useTheme } from "../project";

export type CursorPoint = { frame: number; x: number; y: number };

type CursorProps = {
  /** Шлях курсора в координатах батьківського блока; між точками рух плавний. */
  readonly points: readonly CursorPoint[];
  /** Кадри кліків: курсор стискається, від місця кліку розходиться коло. */
  readonly clicks?: readonly number[];
};

const RIPPLE_FRAMES = 18;

function positionAt(
  points: readonly CursorPoint[],
  frame: number,
): { x: number; y: number } {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return { x: 0, y: 0 };
  if (frame <= first.frame) return first;
  if (frame >= last.frame) return last;
  const index = points.findIndex((point) => point.frame > frame);
  const from = points[index - 1] ?? first;
  const to = points[index] ?? last;
  const t = interpolate(frame, [from.frame, to.frame], [0, 1], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

export const Cursor: React.FC<CursorProps> = ({ points, clicks = [] }) => {
  const frame = useCurrentFrame();
  const { colors } = useTheme();
  const start = points[0]?.frame ?? 0;
  const { x, y } = positionAt(points, frame);
  const press = Math.min(
    1,
    ...clicks.map((click) =>
      interpolate(frame, [click - 3, click, click + 7], [1, 0.78, 1], CLAMP),
    ),
  );

  return (
    <>
      {clicks.map((click) => {
        const at = positionAt(points, click);
        const progress = ramp(frame, click, click + RIPPLE_FRAMES);
        if (frame < click || frame > click + RIPPLE_FRAMES) return null;
        const size = 24 + progress * 92;
        return (
          <span
            key={click}
            style={{
              position: "absolute",
              left: at.x - size / 2,
              top: at.y - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              border: `4px solid ${colors.accent}`,
              background: `${colors.accent}33`,
              opacity: 1 - progress,
            }}
          />
        );
      })}
      <svg
        viewBox="0 0 24 24"
        style={{
          position: "absolute",
          // Вістря стрілки стоїть у точці (x, y).
          left: x - 5,
          top: y - 3,
          width: 44,
          height: 44,
          opacity: ramp(frame, start, start + 8),
          scale: press,
          transformOrigin: "5px 3px",
          filter: "drop-shadow(0 6px 10px rgba(0, 0, 0, 0.55))",
        }}
      >
        <path
          d="M5 3 L5 19.5 L9.3 15.6 L12.2 22 L15.1 20.7 L12.3 14.4 L18 14.2 Z"
          fill="#fff"
          stroke="#111"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
};
