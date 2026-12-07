import type React from "react";
import { Img, staticFile } from "remotion";

import type { Rect, Shot } from "../types";

type ShotViewProps = {
  readonly shot: Shot;
  /** Розмір вікна у відео, px. */
  readonly width: number;
  readonly height: number;
  /** Прокрутка в пікселях відео. */
  readonly scroll?: number;
  /** Смуги, що липнуть до країв вікна; типово — hotspots.header і hotspots.bottomBar знімка. */
  readonly pinTop?: Rect | null;
  readonly pinBottom?: Rect | null;
  readonly style?: React.CSSProperties;
};

/** Вікно, у якому прокручується знімок сторінки; шапка й нижня панель сайту лишаються на місці. */
export const ShotView: React.FC<ShotViewProps> = ({
  shot,
  width,
  height,
  scroll = 0,
  pinTop = shot.hotspots.header ?? null,
  pinBottom = shot.hotspots.bottomBar ?? null,
  style,
}) => {
  const scale = width / shot.width;
  const imageHeight = shot.height * scale;
  const bottomHeight = pinBottom ? pinBottom.h * scale : 0;
  const offset = Math.min(
    Math.max(scroll, 0),
    Math.max(imageHeight - bottomHeight - height, 0),
  );
  const src = staticFile(shot.file);
  const image: React.CSSProperties = {
    position: "absolute",
    left: 0,
    width,
    height: imageHeight,
    maxWidth: "none",
  };

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width,
        height,
        overflow: "hidden",
        ...style,
      }}
    >
      <Img
        src={src}
        style={{ ...image, top: 0, translate: `0px ${-offset}px` }}
      />
      {pinTop ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: Math.max(pinTop.y * scale - offset, 0),
            width,
            height: pinTop.h * scale,
            overflow: "hidden",
          }}
        >
          <Img src={src} style={{ ...image, top: -pinTop.y * scale }} />
        </div>
      ) : null}
      {pinBottom ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            bottom: 0,
            width,
            height: bottomHeight,
            overflow: "hidden",
          }}
        >
          <Img src={src} style={{ ...image, top: -pinBottom.y * scale }} />
        </div>
      ) : null}
    </div>
  );
};

/** Центр елемента сторінки в координатах вікна ShotView. */
export function hotspotPoint(
  shot: Shot,
  name: string,
  width: number,
  scroll = 0,
): { x: number; y: number } {
  const rect = shot.hotspots[name];
  if (!rect)
    throw new Error(
      `У знімку ${shot.file} немає елемента «${name}». Перевірте capture.json.`,
    );
  const scale = width / shot.width;
  return {
    x: (rect.x + rect.w / 2) * scale,
    y: (rect.y + rect.h / 2) * scale - scroll,
  };
}
