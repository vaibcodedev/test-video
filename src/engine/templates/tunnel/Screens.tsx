import { ShotView } from "../../components/ShotView";
import { useProject, useTheme } from "../../project";
import type { Shot } from "../../types";

export const SCREEN = { w: 1000, h: 625 };

export type WallItem = { shot: Shot; offsetY: number };

/** Екрани для прольоту: записи story.wall, для яких є знімок. */
export function useWall(): WallItem[] {
  const { shots, story } = useProject();
  return story.wall
    .map((item) => ({
      shot: shots[item.shot] as Shot | undefined,
      offsetY: item.offsetY ?? 0,
    }))
    .filter((item): item is WallItem => !!item.shot);
}

type ScreenProps = {
  readonly item: WallItem;
  /** Центр екрана в кадрі й масштаб. */
  readonly x: number;
  readonly y: number;
  readonly s: number;
  readonly opacity: number;
  readonly dim: number;
};

/** Екран сайту, що висить у тунелі фронтально до камери. */
export const Screen: React.FC<ScreenProps> = ({
  item,
  x,
  y,
  s,
  opacity,
  dim,
}) => {
  const { colors } = useTheme();
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: SCREEN.w,
        height: SCREEN.h,
        borderRadius: 24,
        overflow: "hidden",
        transformOrigin: "0 0",
        transform: `translate(${x - (SCREEN.w / 2) * s}px, ${y - (SCREEN.h / 2) * s}px) scale(${s})`,
        opacity,
        boxShadow: `0 0 0 2px ${colors.accent}73, 0 40px 100px -30px rgba(0,0,0,0.9), 0 0 110px -30px ${colors.accent}`,
      }}
    >
      <ShotView
        shot={item.shot}
        width={SCREEN.w}
        height={SCREEN.h}
        scroll={(item.offsetY * SCREEN.w) / item.shot.width}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "#000",
          opacity: dim,
        }}
      />
    </div>
  );
};
