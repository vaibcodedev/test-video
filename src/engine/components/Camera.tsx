import type React from "react";

type CameraProps = {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly x?: number;
  readonly y?: number;
  readonly scale?: number;
  readonly rotateX?: number;
  readonly rotateY?: number;
  readonly rotateZ?: number;
  readonly opacity?: number;
  /** Точка, навколо якої камера наближає й повертає, px від лівого верхнього кута. */
  readonly origin?: { x: number; y: number };
  readonly children: React.ReactNode;
};

/** Об'ємна «камера»: рухає, наближає й повертає свій вміст у перспективі. */
export const Camera: React.FC<CameraProps> = ({
  left,
  top,
  width,
  height,
  x = 0,
  y = 0,
  scale = 1,
  rotateX = 0,
  rotateY = 0,
  rotateZ = 0,
  opacity = 1,
  origin,
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      width,
      height,
      perspective: 2400,
    }}
  >
    <div
      style={{
        width,
        height,
        opacity,
        transformOrigin: origin ? `${origin.x}px ${origin.y}px` : "50% 50%",
        // Рядок transform, а не окремі властивості: порядок поворотів у перспективі важливий.
        transform: `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
      }}
    >
      {children}
    </div>
  </div>
);
