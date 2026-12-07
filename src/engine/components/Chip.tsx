import { useCurrentFrame } from "remotion";

import { ramp } from "../motion";
import { useTheme } from "../project";

type ChipProps = {
  readonly children: string;
  /** Кадр сцени, з якого плашка з'являється. */
  readonly from: number;
  readonly fontSize?: number;
};

export const Chip: React.FC<ChipProps> = ({
  children,
  from,
  fontSize = 30,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const progress = ramp(frame, from, from + 14);

  return (
    <span
      style={{
        fontFamily: fonts.text,
        fontWeight: 600,
        fontSize,
        lineHeight: 1,
        color: colors.ink,
        padding: "0.62em 1em",
        borderRadius: 999,
        background: colors.card,
        boxShadow: `inset 0 0 0 1px ${colors.line}`,
        whiteSpace: "nowrap",
        opacity: progress,
        translate: `0px ${(1 - progress) * 22}px`,
      }}
    >
      {children}
    </span>
  );
};
