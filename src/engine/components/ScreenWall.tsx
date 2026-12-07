import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

import { useTheme } from "../project";
import type { Shot } from "../types";

export type WallCard = {
  readonly shot: Shot;
  /** З якого місця сторінки показувати картку, CSS-пікселі від верху. */
  readonly offsetY?: number;
};

type ScreenWallProps = {
  readonly cards: readonly WallCard[];
  readonly columns?: number;
  /** Швидкість колонок, px за кадр. */
  readonly speed?: number;
  readonly opacity?: number;
};

const CARD_WIDTH = 620;
const CARD_HEIGHT = 388;
const GAP = 30;
const REPEAT = 3;

/** Нахилена «стіна» з екранів сайту: колонки повільно їдуть назустріч одна одній. */
export const ScreenWall: React.FC<ScreenWallProps> = ({
  cards,
  columns = 4,
  speed = 2.2,
  opacity = 0.55,
}) => {
  const frame = useCurrentFrame();
  const { colors } = useTheme();
  const perColumn = Array.from({ length: columns }, (_, column) =>
    cards.filter((_card, index) => index % columns === column),
  );

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          perspective: 2200,
          opacity,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: GAP,
            transform: "rotateX(50deg) rotateZ(-26deg) scale(1.2)",
          }}
        >
          {perColumn.map((columnCards, column) => {
            const loop = columnCards.length * (CARD_HEIGHT + GAP);
            const direction = column % 2 === 0 ? 1 : -1;
            // Зсув у межах ±половини циклу: три повтори колонки завжди перекривають кадр.
            const shift =
              ((((frame * speed * direction) % loop) + loop) % loop) - loop / 2;
            return (
              <div
                key={column}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: GAP,
                  translate: `0px ${shift}px`,
                }}
              >
                {Array.from({ length: REPEAT }, (_, round) =>
                  columnCards.map((card, index) => (
                    <div
                      key={`${round}-${index}`}
                      style={{
                        position: "relative",
                        width: CARD_WIDTH,
                        height: CARD_HEIGHT,
                        borderRadius: 20,
                        overflow: "hidden",
                        boxShadow: `0 0 0 1px ${colors.line}`,
                      }}
                    >
                      <Img
                        src={staticFile(card.shot.file)}
                        style={{
                          position: "absolute",
                          left: 0,
                          top:
                            -((card.offsetY ?? 0) * CARD_WIDTH) /
                            card.shot.width,
                          width: CARD_WIDTH,
                          maxWidth: "none",
                        }}
                      />
                    </div>
                  )),
                )}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 50%, ${colors.page}cc 0%, ${colors.page}66 45%, ${colors.page} 90%)`,
        }}
      />
    </AbsoluteFill>
  );
};
