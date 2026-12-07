import { ramp } from "../../engine/motion";
import type { LogoProps } from "../../engine/types";
import { THEME } from "./theme";

// Відскок яблука наприкінці падіння.
const bounce = (t: number) => {
  if (t < 0.6) return (t / 0.6) ** 2;
  const u = (t - 0.8) / 0.2;
  return 1 - 0.18 * (1 - u * u);
};

/**
 * Логотип «ionov_store.»: замість крапки над «i» — яблуко. `progress` 0…1 збирає його:
 * виростає ніжка «i», проявляється напис, згори падає яблуко.
 * Геометрія в em знята з компонента Wordmark магазину (Unbounded 600, трекінг −0,035em).
 */
export const Logo: React.FC<LogoProps> = ({ fontSize, progress = 1 }) => {
  const stem = ramp(progress, 0, 0.4);
  const text = ramp(progress, 0.1, 0.7);
  const apple = ramp(progress, 0.3, 1, 0, 1, (t) => t);

  return (
    <div
      style={{
        fontFamily: THEME.fonts.head,
        fontWeight: 600,
        fontSize,
        lineHeight: 1,
        letterSpacing: "-0.035em",
        color: THEME.colors.ink,
        whiteSpace: "nowrap",
        display: "flex",
        alignItems: "baseline",
      }}
    >
      <span
        style={{
          position: "relative",
          display: "inline-block",
          width: 0,
          height: 0,
        }}
      >
        <svg
          viewBox="0 0 24 28"
          style={{
            position: "absolute",
            bottom: "0.63em",
            left: "-0.0075em",
            width: "0.32em",
            height: "0.373em",
            fill: THEME.colors.accent,
            overflow: "visible",
            opacity: ramp(apple, 0, 0.15),
            translate: `0px ${-(1 - bounce(apple)) * 0.55}em`,
          }}
        >
          <path d="M12 12.4C10.8 10.8 9 10 7 10 3.4 10 .8 12.8.8 16.8c0 5.5 3.5 10.8 7.6 10.8 1.5 0 2.3-.7 3.6-.7s2.1.7 3.6.7c4.1 0 7.6-5.3 7.6-10.8 0-4-2.6-6.8-6.2-6.8-2 0-3.8.8-5 2.4Z" />
          <path d="M12.4 9.8C17 9.6 19.6 5.6 19 .4 14.2.8 11.6 4.8 12.4 9.8Z" />
        </svg>
      </span>
      <span
        style={{
          display: "inline-block",
          marginLeft: "0.06em",
          marginRight: "0.025em",
          width: "0.185em",
          height: "0.565em",
          background: "currentColor",
          transformOrigin: "50% 100%",
          scale: `1 ${stem}`,
        }}
      />
      <span
        style={{
          display: "inline-block",
          opacity: text,
          translate: `${(text - 1) * 0.24}em 0px`,
        }}
      >
        onov_store<span style={{ color: THEME.colors.accent }}>.</span>
      </span>
    </div>
  );
};
