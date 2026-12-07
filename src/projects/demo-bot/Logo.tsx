import { ramp } from "../../engine/motion";
import type { LogoProps } from "../../engine/types";
import { THEME } from "./theme";

const WORD = "orderbot";

/** Напис «orderbot» з акцентною крапкою. `progress` 0…1: літери стають по одній, крапка вискакує останньою. */
export const Logo: React.FC<LogoProps> = ({ fontSize, progress = 1 }) => {
  const dot = ramp(progress, 0.68, 1);

  return (
    <div
      style={{
        fontFamily: THEME.fonts.head,
        fontWeight: 600,
        fontSize,
        lineHeight: 1,
        letterSpacing: "-0.04em",
        color: THEME.colors.ink,
        whiteSpace: "nowrap",
        display: "flex",
        alignItems: "baseline",
      }}
    >
      {WORD.split("").map((letter, index) => {
        const shown = ramp(progress, index * 0.07, index * 0.07 + 0.3);
        return (
          <span
            key={index}
            style={{
              display: "inline-block",
              opacity: shown,
              translate: `0px ${(1 - shown) * 0.3}em`,
            }}
          >
            {letter}
          </span>
        );
      })}
      <span
        style={{
          display: "inline-block",
          width: "0.2em",
          height: "0.2em",
          marginLeft: "0.07em",
          borderRadius: "50%",
          background: THEME.colors.accent,
          boxShadow: `0 0 0.28em ${THEME.colors.accent}`,
          opacity: ramp(progress, 0.68, 0.8),
          scale: 0.3 + 0.7 * dot + 0.5 * Math.sin(Math.PI * dot),
        }}
      />
    </div>
  );
};
