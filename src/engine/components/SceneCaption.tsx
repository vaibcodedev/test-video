import { useCurrentFrame } from "remotion";

import { ramp } from "../motion";
import { useTheme } from "../project";

type SceneCaptionProps = {
  readonly index: string;
  readonly title: string;
  readonly text: string;
  /** Кадр сцени, з якого підпис з'являється. */
  readonly from?: number;
  /** Кадр сцени, з якого підпис зникає; без значення лишається до кінця. */
  readonly until?: number;
  readonly left?: number;
  readonly width?: number;
};

const STAGGER = 6;

/** Підпис сцени в лівій колонці: номер, назва й одне речення, рядки з'являються по черзі. */
export const SceneCaption: React.FC<SceneCaptionProps> = ({
  index,
  title,
  text,
  from = 0,
  until,
  left = 96,
  width = 430,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const exit = until === undefined ? 1 : 1 - ramp(frame, until, until + 12);
  const line = (order: number) => {
    const progress = ramp(
      frame,
      from + order * STAGGER,
      from + order * STAGGER + 16,
    );
    return {
      opacity: progress * exit,
      translate: `0px ${(1 - progress) * 36}px`,
    };
  };

  return (
    <div
      style={{
        position: "absolute",
        left,
        top: 0,
        bottom: 0,
        width,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 26,
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, ...line(0) }}
      >
        <span
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: 30,
            color: colors.accent,
          }}
        >
          {index}
        </span>
        <span
          style={{
            width: 72,
            height: 3,
            borderRadius: 2,
            background: colors.accent,
          }}
        />
      </div>
      <div
        style={{
          fontFamily: fonts.head,
          fontWeight: 600,
          fontSize: 78,
          lineHeight: 1.02,
          letterSpacing: "-0.035em",
          color: colors.ink,
          ...line(1),
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontFamily: fonts.text,
          fontWeight: 500,
          fontSize: 33,
          lineHeight: 1.32,
          color: colors.muted,
          ...line(2),
        }}
      >
        {text}
      </div>
    </div>
  );
};
