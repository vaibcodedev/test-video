import type React from "react";

import { BROWSER_BAR, BrowserFrame } from "./BrowserFrame";
import { Camera } from "./Camera";

export type Stage = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type CameraMove = Omit<
  React.ComponentProps<typeof Camera>,
  "left" | "top" | "width" | "height" | "children"
>;

type BrowserStageProps = {
  readonly stage: Stage;
  readonly title: React.ReactNode;
  readonly camera?: CameraMove;
  /** Шар поверх вікна в координатах вмісту сторінки: виноски, що не мають обрізатися рамкою. */
  readonly overlay?: React.ReactNode;
  /** Вміст вікна: знімки сторінок і курсор. */
  readonly children: React.ReactNode;
};

/** Вікно браузера під «камерою». Розмір вмісту: stage.width × stageContentHeight(stage). */
export const BrowserStage: React.FC<BrowserStageProps> = ({
  stage,
  title,
  camera,
  overlay,
  children,
}) => (
  <Camera {...stage} {...camera}>
    <BrowserFrame width={stage.width} height={stage.height} title={title}>
      {children}
    </BrowserFrame>
    <div
      style={{
        position: "absolute",
        left: 0,
        top: BROWSER_BAR,
        width: stage.width,
        height: 0,
      }}
    >
      {overlay}
    </div>
  </Camera>
);

export const stageContentHeight = (stage: Stage) => stage.height - BROWSER_BAR;

/** Точка вмісту сторінки в координатах самого вікна (для origin камери). */
export const stagePoint = (point: { x: number; y: number }) => ({
  x: point.x,
  y: point.y + BROWSER_BAR,
});
