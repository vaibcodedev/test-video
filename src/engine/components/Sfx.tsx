import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";

import { useProject } from "../project";

type SfxProps = {
  /** Файл із public/sfx без розширення. */
  readonly name: "whoosh" | "mouse-click" | "switch";
  /** Кадр сцени, з якого звук починається. */
  readonly at: number;
  readonly volume?: number;
};

/** Короткий звук у потрібному кадрі; мовчить, якщо в проєкті `sound: false`. */
export const Sfx: React.FC<SfxProps> = ({ name, at, volume = 0.5 }) => {
  const { sound } = useProject();
  if (!sound) return null;

  return (
    <Sequence from={at} layout="none" name={`sfx: ${name}`}>
      <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
    </Sequence>
  );
};
