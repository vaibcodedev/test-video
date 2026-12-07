import type React from "react";

import { useTheme } from "../project";

export const BROWSER_BAR = 56;

type BrowserFrameProps = {
  readonly width: number;
  readonly height: number;
  readonly title: React.ReactNode;
  readonly children: React.ReactNode;
};

/** Вікно браузера. Вміст малюється в області width × (height − BROWSER_BAR). */
export const BrowserFrame: React.FC<BrowserFrameProps> = ({
  width,
  height,
  title,
  children,
}) => {
  const { colors, fonts } = useTheme();

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 22,
        overflow: "hidden",
        background: "#0b0b0c",
        boxShadow: `0 0 0 1px ${colors.line}, 0 50px 120px -30px rgba(0, 0, 0, 0.85), 0 0 160px -60px ${colors.accent}55`,
      }}
    >
      <div
        style={{
          height: BROWSER_BAR,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 22px",
          background: "#19191b",
          borderBottom: `1px solid ${colors.line}`,
        }}
      >
        {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
          <span
            key={color}
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: color,
            }}
          />
        ))}
        <div
          style={{
            position: "relative",
            margin: "0 auto",
            width: 520,
            height: 34,
            borderRadius: 17,
            background: colors.chip,
            color: colors.muted,
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 17,
          }}
        >
          {title}
        </div>
        <span style={{ width: 62 }} />
      </div>
      <div
        style={{
          position: "relative",
          height: height - BROWSER_BAR,
          overflow: "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Підпис вкладки по центру адресного рядка: два підписи можна накласти й змінити один одним. */
export const TabTitle: React.FC<{
  readonly children: React.ReactNode;
  readonly opacity?: number;
}> = ({ children, opacity = 1 }) => (
  <span
    style={{
      position: "absolute",
      inset: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      opacity,
    }}
  >
    {children}
  </span>
);
