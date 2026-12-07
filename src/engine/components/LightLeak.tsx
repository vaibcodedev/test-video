import { lightLeak } from "@remotion/effects/light-leak";
import { interpolate, Solid, useCurrentFrame, useVideoConfig } from "remotion";

import { CLAMP } from "../motion";

type LightLeakProps = {
  readonly seed?: number;
  readonly hueShift?: number;
};

/** Спалах світла поверх склейки двох сцен: розкривається до середини й згасає. */
export const LightLeak: React.FC<LightLeakProps> = ({
  seed = 0,
  hueShift = 0,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();

  return (
    <Solid
      width={width}
      height={height}
      effects={[
        lightLeak({
          seed,
          hueShift,
          progress: interpolate(
            frame,
            [0, durationInFrames - 1],
            [0, 1],
            CLAMP,
          ),
        }),
      ]}
    />
  );
};
