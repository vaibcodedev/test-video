import { useCurrentFrame } from "remotion";

import { ramp } from "../motion";
import { useTheme } from "../project";

const COUNT_FRAMES = 30;

// Вузький нерозривний пробіл між розрядами: «1 058».
const formatCount = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export type StatData = {
  readonly label: string;
  /** Число дораховується від нуля; `text` показується як є. */
  readonly value?: number;
  readonly text?: string;
};

type StatProps = StatData & {
  /** Кадр сцени, з якого показник з'являється. */
  readonly from: number;
};

export const Stat: React.FC<StatProps> = ({ label, value, text, from }) => {
  const frame = useCurrentFrame();
  const { colors, fonts } = useTheme();
  const shown =
    value === undefined
      ? text
      : formatCount(
          Math.round(ramp(frame, from, from + COUNT_FRAMES, 0, value)),
        );
  const progress = ramp(frame, from, from + 20);

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: 18,
        padding: "46px 44px",
        borderRadius: 36,
        background: colors.card,
        boxShadow: `inset 0 0 0 1px ${colors.line}`,
        opacity: ramp(frame, from, from + 14),
        translate: `0px ${(1 - progress) * 50}px`,
      }}
    >
      <span
        style={{
          fontFamily: fonts.head,
          fontWeight: 600,
          fontSize: 104,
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
          fontSize: 36,
          color: colors.ink,
        }}
      >
        {label}
      </span>
    </div>
  );
};
