import { AbsoluteFill, useCurrentFrame } from "remotion";

import { useTheme } from "../project";

/** Тло сцени: колір сторінки, сітка з крапок і два відблиски акценту, що повільно пливуть. */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { colors } = useTheme();

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${colors.ink}14 1.5px, transparent 1.5px)`,
          backgroundSize: "44px 44px",
          backgroundPosition: `${frame * 0.25}px ${frame * 0.15}px`,
          maskImage:
            "radial-gradient(ellipse at 50% 50%, black 10%, transparent 75%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1100,
          height: 1100,
          left: -260,
          top: -420,
          borderRadius: "50%",
          background: `radial-gradient(closest-side, ${colors.accent}2e, transparent)`,
          translate: `${frame * 0.5}px ${frame * 0.25}px`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          right: -260,
          bottom: -420,
          borderRadius: "50%",
          background: `radial-gradient(closest-side, ${colors.accent}1a, transparent)`,
          translate: `${-frame * 0.4}px ${-frame * 0.2}px`,
        }}
      />
    </AbsoluteFill>
  );
};
