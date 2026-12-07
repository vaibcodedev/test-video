import type React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";

import { useProject, useTheme } from "./project";
import { COVER_FRAMES, type Rect, type Shot } from "./types";

/** Вікно сторінки на картці в умовних пікселях площини. */
export const COVER_VIEW = { w: 1440, h: 900 };

/** Фаза циклу картки: 0…2π. Увесь рух — sin/cos від неї, тому кадр 0 збігається з останнім. */
export function useCoverLoop(): number {
  return (2 * Math.PI * useCurrentFrame()) / COVER_FRAMES;
}

export type CoverScreenSource = { shot?: Shot; offsetY: number };

const landscape = (shot: Shot | undefined): shot is Shot =>
  !!shot && shot.width >= 900;

/** Головний екран роботи: «home», далі перший широкий знімок зі стіни, далі будь-який. */
export function useCoverPage() {
  const { shots, story } = useProject();
  const names = [
    "home",
    ...story.wall.map((item) => item.shot),
    ...Object.keys(shots),
  ];
  const shot =
    names.map((name) => shots[name]).find(landscape) ?? Object.values(shots)[0];
  const k = shot ? COVER_VIEW.w / shot.width : 1;
  const inView = (rect: Rect | undefined): Rect | undefined => {
    if (!rect) return undefined;
    const scaled = {
      x: rect.x * k,
      y: rect.y * k,
      w: rect.w * k,
      h: rect.h * k,
    };
    return scaled.x >= 0 &&
      scaled.y >= 0 &&
      scaled.x + scaled.w <= COVER_VIEW.w + 1 &&
      scaled.y + scaled.h <= COVER_VIEW.h
      ? scaled
      : undefined;
  };
  const header = inView(shot?.hotspots.header) ?? {
    x: 0,
    y: 0,
    w: COVER_VIEW.w,
    h: 76,
  };
  const target = Object.entries(shot?.hotspots ?? {})
    .filter(([name]) => name !== "header" && name !== "bottomBar")
    .map(([, rect]) => inView(rect))
    .find(
      (rect): rect is Rect =>
        !!rect &&
        rect.w >= 240 &&
        rect.h >= 80 &&
        rect.h <= COVER_VIEW.h * 0.6 &&
        rect.y >= header.y + header.h,
    ) ?? { x: 96, y: 300, w: 620, h: 300 };
  return { shot, header, target };
}

/** Екрани для багатьох пластин: зі стіни сценарію; якщо їх мало — та сама сторінка з різних місць. */
export function useCoverWall(count: number): CoverScreenSource[] {
  const { shots, story } = useProject();
  const page = useCoverPage().shot;
  const seen = new Set<string>();
  const wall: CoverScreenSource[] = [];
  for (const item of story.wall) {
    const shot = shots[item.shot];
    const key = `${item.shot}:${item.offsetY ?? 0}`;
    if (!landscape(shot) || seen.has(key)) continue;
    seen.add(key);
    wall.push({ shot, offsetY: item.offsetY ?? 0 });
  }
  if (page) {
    const step = (COVER_VIEW.h * page.width) / COVER_VIEW.w;
    for (let i = 0; wall.length < count && i < count; i++) {
      const key = `page:${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      wall.push({
        shot: page,
        offsetY: Math.max(0, Math.min(i * step * 0.8, page.height - step)),
      });
    }
  }
  while (wall.length < count) wall.push({ offsetY: 0 });
  return wall.slice(0, count);
}

type CoverScreenProps = CoverScreenSource & {
  /** Яку частину вікна сторінки показати (у пікселях площини). */
  readonly rect?: Rect;
  readonly style?: React.CSSProperties;
};

const BARS: Rect[] = [
  { x: 96, y: 150, w: 620, h: 64 },
  { x: 96, y: 240, w: 460, h: 26 },
  { x: 96, y: 284, w: 380, h: 26 },
  { x: 96, y: 620, w: 390, h: 220 },
  { x: 526, y: 620, w: 390, h: 220 },
  { x: 956, y: 620, w: 390, h: 220 },
];

/** Шматок сторінки; у проєкті без знімків — умовний макет, щоб мотив шаблону лишався цілим. */
export const CoverScreen: React.FC<CoverScreenProps> = ({
  shot,
  offsetY,
  rect = { x: 0, y: 0, ...COVER_VIEW },
  style,
}) => {
  const { colors } = useTheme();
  const k = shot ? COVER_VIEW.w / shot.width : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: rect.w,
        height: rect.h,
        overflow: "hidden",
        background: colors.page,
        ...style,
      }}
    >
      {shot ? (
        <Img
          src={staticFile(shot.file)}
          style={{
            position: "absolute",
            left: -rect.x,
            top: -rect.y - offsetY * k,
            width: COVER_VIEW.w,
            height: shot.height * k,
            maxWidth: "none",
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            left: -rect.x,
            top: -rect.y,
            ...COVER_VIEW,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: COVER_VIEW.w,
              height: 76,
              background: colors.card,
              boxShadow: `inset 0 -1px 0 ${colors.line}`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 96,
              top: 24,
              width: 180,
              height: 28,
              borderRadius: 14,
              background: colors.accent,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 800,
              top: 130,
              width: 544,
              height: 410,
              borderRadius: 28,
              background: `linear-gradient(135deg, ${colors.accent}55, ${colors.card})`,
            }}
          />
          {BARS.map((bar, index) => (
            <div
              key={index}
              style={{
                position: "absolute",
                left: bar.x,
                top: bar.y,
                width: bar.w,
                height: bar.h,
                borderRadius: Math.min(bar.h / 2, 24),
                background: index === 0 ? `${colors.ink}cc` : colors.chip,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/** Кегль назви, за якого вона вміщається в ширину одним-двома рядками. */
export function coverTitleSize(title: string, width: number, max: number) {
  const lines = title.length > 16 && title.includes(" ") ? 2 : 1;
  const longest = Math.ceil(title.length / lines) + (lines > 1 ? 2 : 0);
  return Math.round(Math.max(44, Math.min(max, width / (longest * 0.74))));
}
