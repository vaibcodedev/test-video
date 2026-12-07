import type { Shot } from "../types";
import { ShotView } from "./ShotView";

const BEZEL = 12;

type PhoneFrameProps = {
  readonly shot: Shot;
  readonly screenWidth: number;
  readonly screenHeight: number;
  /** Прокрутка сторінки в пікселях відео. */
  readonly scroll?: number;
  readonly glow: string;
};

/** Телефон зі сторінкою всередині; шапка й нижня панель сайту лишаються на місці під час прокрутки. */
export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  shot,
  screenWidth,
  screenHeight,
  scroll,
  glow,
}) => (
  <div
    style={{
      width: screenWidth + BEZEL * 2,
      height: screenHeight + BEZEL * 2,
      padding: BEZEL,
      borderRadius: 54,
      background: "#0b0b0c",
      boxShadow: `0 0 0 2px #3a3a3d, 0 40px 90px -30px rgba(0, 0, 0, 0.9), 0 0 120px -50px ${glow}`,
    }}
  >
    <div
      style={{
        position: "relative",
        width: screenWidth,
        height: screenHeight,
        borderRadius: 42,
        overflow: "hidden",
      }}
    >
      <ShotView
        shot={shot}
        width={screenWidth}
        height={screenHeight}
        scroll={scroll}
      />
    </div>
  </div>
);

export const phoneSize = (screenWidth: number, screenHeight: number) => ({
  width: screenWidth + BEZEL * 2,
  height: screenHeight + BEZEL * 2,
});
