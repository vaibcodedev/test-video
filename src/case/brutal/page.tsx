// Розділ «page»: камера по знімках сайту, панель кошика та ефекти поверх вікна.
import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  staticFile,
  useCurrentFrame,
} from "remotion";

import type { Shot } from "../../engine/types";
import { tween } from "../kit";
import {
  BLACK,
  Hand,
  mix,
  MONO,
  MOVE,
  POSTER,
  rectOf,
  shotOf,
  Sticker,
  useBrutal,
  WHITE,
} from "./kit";
import type { Section, Step } from "./types";

type PageSection = Extract<Section, { type: "page" }>;

/** Головне вікно на екрані та його внутрішня частина. */
export const WINDOW = { x: 140, y: 164, w: 1640, h: 812, bar: 56 };
const INNER = { w: WINDOW.w - 12, h: WINDOW.h - WINDOW.bar - 12 };

export type View = {
  at: number;
  shot: string;
  x: number;
  y: number;
  zoom: number;
  move?: number;
  slide?: boolean;
};

/** Положення знімка всередині вікна. */
export function place(view: View, shot: Shot, w: number, h: number) {
  const scale = (w / shot.width) * view.zoom;
  const clamp = (value: number, size: number, frame: number) =>
    Math.min(0, Math.max(value, frame - size));
  return {
    scale,
    left: clamp(w / 2 - view.x * scale, shot.width * scale, w),
    top: clamp(h / 2 - view.y * scale, shot.height * scale, h),
  };
}

/** Точка сторінки на екрані за вказаного виду в головному вікні. */
function onScreen(view: View, shot: Shot, x: number, y: number) {
  const at = place(view, shot, INNER.w, INNER.h);
  return {
    x: WINDOW.x + 6 + at.left + x * at.scale,
    y: WINDOW.y + 6 + WINDOW.bar + at.top + y * at.scale,
    scale: at.scale,
  };
}

export type Timed = Step & { start: number; end: number; view: View };

/** Кроки з абсолютними кадрами та видом камери кожного. */
export function timeline(
  section: PageSection,
  start: number,
  lengths: number[],
  shots: Record<string, Shot>,
): Timed[] {
  let at = start;
  return section.steps.map((step, i) => {
    const shot = shotOf(shots, step.shot);
    const zoom = step.zoom ?? 1;
    let [x, y] = [shot.width / 2, 0];
    if (typeof step.focus === "string") {
      const rect = rectOf(shots, step.shot, step.focus);
      [x, y] = [rect.x + rect.w / 2, rect.y + rect.h / 2];
    } else if (step.focus) [x, y] = step.focus;
    const timed = {
      ...step,
      start: at,
      end: at + lengths[i],
      view: { at, shot: step.shot, x, y, zoom },
    };
    at += lengths[i];
    return timed;
  });
}

/** Види камери: політ у межах сторінки, миттєва зміна після кліку, в'їзд нової сторінки. */
export function viewsOf(steps: Timed[]): View[] {
  return steps.map((step, i) => {
    const previous = steps[i - 1];
    const sameShot = previous && previous.shot === step.shot;
    return {
      ...step.view,
      slide: step.slide,
      move:
        sameShot && !step.slide
          ? Math.min(34, step.end - step.start)
          : undefined,
    };
  });
}

export const Frame: React.FC<{
  view: View;
  w: number;
  h: number;
  offset?: number;
}> = ({ view, w, h, offset = 0 }) => {
  const { shots, siteColor } = useBrutal();
  const shot = shotOf(shots, view.shot);
  const at = place(view, shot, w, h);
  return (
    <div
      style={{
        position: "absolute",
        left: offset,
        top: 0,
        width: w,
        height: h,
        overflow: "hidden",
        background: siteColor,
        borderLeft: offset > 0 ? `6px solid ${BLACK}` : undefined,
      }}
    >
      <Img
        src={staticFile(shot.file)}
        style={{
          position: "absolute",
          left: at.left,
          top: at.top,
          width: shot.width * at.scale,
          maxWidth: "none",
        }}
      />
    </div>
  );
};

export const Views: React.FC<{ list: View[]; w: number; h: number }> = ({
  list,
  w,
  h,
}) => {
  const frame = useCurrentFrame();
  let current = list[0];
  let previous = list[0];
  for (const next of list.slice(1)) {
    if (frame < next.at) break;
    previous = current;
    const t = next.move ? tween(frame, next.at, next.move, 0, 1, MOVE) : 1;
    current = {
      ...next,
      x: mix(current.x, next.x, t),
      y: mix(current.y, next.y, t),
      zoom: mix(current.zoom, next.zoom, t),
    };
  }
  const entering = current.slide ? tween(frame, current.at, 26, w, 0, MOVE) : 0;
  return (
    <>
      {entering > 0 ? <Frame view={previous} w={w} h={h} /> : null}
      <Frame view={current} w={w} h={h} offset={entering} />
    </>
  );
};

/** Панель поверх сторінки. Кадри відносно початку кроку: виїзд 0–28, приліт 48. */
export const Drawer: React.FC<{ steps: Timed[]; w: number }> = ({
  steps,
  w,
}) => {
  const frame = useCurrentFrame();
  const { shots } = useBrutal();
  const step = steps
    .filter((item) => item.drawer)
    .find((i) => frame >= i.start);
  if (!step?.drawer) return null;
  const { shot: name, element, fly } = step.drawer;
  const shot = shotOf(shots, name);
  const rect = rectOf(shots, name, element);
  const open = tween(frame, step.start, 28, 0, 1, MOVE);
  const scale = w / shot.width;
  return (
    <>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${open * 0.55})` }} />
      <div
        style={{
          position: "absolute",
          left: (rect.x + rect.w * (1 - open)) * scale,
          top: rect.y * scale,
          width: rect.w * scale,
          height: rect.h * scale,
          overflow: "hidden",
          borderLeft: `6px solid ${BLACK}`,
        }}
      >
        <Img
          src={staticFile(shot.file)}
          style={{
            position: "absolute",
            left: -rect.x * scale,
            top: -rect.y * scale,
            width: shot.width * scale,
            maxWidth: "none",
          }}
        />
        {fly?.hide && frame < step.start + 48 ? (
          <div
            style={{
              position: "absolute",
              left: (fly.hide[0] - rect.x) * scale,
              top: (fly.hide[1] - rect.y) * scale,
              width: fly.hide[2] * scale,
              height: fly.hide[3] * scale,
              background: "#232325",
            }}
          />
        ) : null}
      </div>
    </>
  );
};

/** Товар летить у панель по дузі й розсипається пікселями. */
const Fly: React.FC<{ step: Timed }> = ({ step }) => {
  const frame = useCurrentFrame();
  const { shots, accent } = useBrutal();
  const fly = step.drawer?.fly;
  if (!fly) return null;
  const start = step.start + 8;
  const land = start + 40;
  if (frame < start || frame > land + 26) return null;
  const shot = shotOf(shots, step.shot);
  const rect = rectOf(shots, step.shot, fly.from);
  const a = onScreen(step.view, shot, rect.x + rect.w / 2, rect.y + rect.h / 2);
  const b = onScreen(step.view, shot, fly.to[0], fly.to[1]);
  const t = tween(frame, start, 40, 0, 1, MOVE);
  const burst = frame - land;
  if (burst < 0)
    return (
      <div
        style={{
          position: "absolute",
          left: mix(a.x, b.x, t) - 90,
          top: mix(a.y, b.y, t) - 90 - Math.sin(Math.PI * t) * 220,
          width: 180,
          height: 180,
          background: WHITE,
          border: `6px solid ${BLACK}`,
          boxShadow: `12px 12px 0 ${BLACK}`,
          rotate: `${t * 360}deg`,
          scale: String(mix(1.2, 0.6, t)),
          zIndex: 9,
        }}
      >
        <Img
          src={staticFile(fly.image)}
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      </div>
    );
  return (
    <>
      {Array.from({ length: 22 }, (_, i) => {
        const angle = (i / 22) * Math.PI * 2;
        const reach = (70 + (i % 5) * 34) * tween(burst, 0, 24, 0, 1);
        const size = 14 + (i % 3) * 8;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: b.x + Math.cos(angle) * reach,
              top: b.y + Math.sin(angle) * reach + burst * burst * 0.12,
              width: size,
              height: size,
              background: i % 3 === 0 ? WHITE : accent,
              border: `3px solid ${BLACK}`,
              opacity: burst > 20 ? 0 : 1,
              zIndex: 9,
            }}
          />
        );
      })}
    </>
  );
};

/** Товар виходить зі сторінки великим планом. */
const PopImage: React.FC<{ step: Timed }> = ({ step }) => {
  const frame = useCurrentFrame();
  const { shots } = useBrutal();
  const pop = step.popImage;
  if (!pop) return null;
  const from = step.start + 36;
  const out =
    tween(frame, from, 30, 0, 1, Easing.out(Easing.back(1.4))) -
    tween(frame, step.end - 8, 18, 0, 1, MOVE);
  if (frame < from || out <= 0.001) return null;
  const origin = onScreen(
    step.view,
    shotOf(shots, step.shot),
    pop.from[0],
    pop.from[1],
  );
  const size = mix(360, 900, out);
  return (
    <Img
      src={staticFile(pop.image)}
      style={{
        position: "absolute",
        width: size,
        height: size,
        objectFit: "contain",
        left: mix(origin.x, 1420, out) - size / 2,
        top: mix(origin.y, 560, out) - size / 2,
        rotate: `${out * 9}deg`,
        filter: `drop-shadow(${24 * out}px ${24 * out}px 0 ${BLACK})`,
        zIndex: 6,
      }}
    />
  );
};

/** Ділянка сторінки піднімається на місці з жорсткою тінню. */
const Lift: React.FC<{
  step: Timed;
  area: [number, number, number, number];
  index: number;
}> = ({ step, area, index }) => {
  const frame = useCurrentFrame();
  const { shots } = useBrutal();
  const from = step.start + 40 + index * 8;
  const up =
    tween(frame, from, 22, 0, 1, Easing.out(Easing.back(1.7))) -
    tween(frame, step.end - 8 + index * 3, 14, 0, 1, MOVE);
  if (frame < from || up <= 0.001) return null;
  const shot = shotOf(shots, step.shot);
  const [x, y, w, h] = area;
  const origin = onScreen(step.view, shot, x, y);
  const { scale } = origin;
  return (
    <div
      style={{
        position: "absolute",
        left: origin.x,
        top: origin.y,
        width: w * scale,
        height: h * scale,
        overflow: "hidden",
        border: `6px solid ${BLACK}`,
        boxShadow: `${22 * up}px ${22 * up}px 0 ${BLACK}`,
        scale: String(1 + 0.1 * up),
        translate: `${-14 * up}px ${-22 * up}px`,
        rotate: `${(index % 2 ? 2.5 : -2) * up}deg`,
        zIndex: 6,
      }}
    >
      <Img
        src={staticFile(shot.file)}
        style={{
          position: "absolute",
          left: -x * scale - 6,
          top: -y * scale - 6,
          width: shot.width * scale,
          maxWidth: "none",
        }}
      />
    </div>
  );
};

/** Великий таймер; останнє число цокає. */
const Countdown: React.FC<{ step: Timed }> = ({ step }) => {
  const frame = useCurrentFrame();
  const { accent, onAccent } = useBrutal();
  const cells = step.countdown;
  const from = step.start + 40;
  const to = step.end - 10;
  if (!cells || frame < from || frame > to + 16) return null;
  const last = Number(cells[cells.length - 1][0]);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 520,
        display: "flex",
        justifyContent: "center",
        gap: 40,
        zIndex: 6,
      }}
    >
      {cells.map(([value, label], i) => {
        const active = i === cells.length - 1;
        const shown =
          tween(frame, from + i * 4, 20, 0, 1, Easing.out(Easing.back(1.8))) -
          tween(frame, to + i * 2, 12, 0, 1, MOVE);
        return (
          <div
            key={label}
            style={{
              width: 290,
              height: 320,
              background: active ? accent : WHITE,
              color: active ? onAccent : BLACK,
              border: `7px solid ${BLACK}`,
              boxShadow: `18px 18px 0 ${BLACK}`,
              scale: String(Math.max(0, shown)),
              rotate: `${i % 2 ? 3 : -3}deg`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                fontFamily: POSTER,
                fontWeight: 900,
                fontSize: 200,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {active && Number.isFinite(last)
                ? last - Math.floor((frame - from) / 20)
                : value}
            </div>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 36 }}>
              {label}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Усе, що відбувається поверх вікна під час кроків сторінки. */
export const Effects: React.FC<{ steps: Timed[] }> = ({ steps }) => {
  const { shots } = useBrutal();
  return (
    <>
      {steps.map((step, i) => {
        let hand = null;
        if (step.click) {
          const rect = rectOf(shots, step.shot, step.click);
          const point = onScreen(
            step.view,
            shotOf(shots, step.shot),
            rect.x + rect.w / 2,
            rect.y + rect.h / 2,
          );
          hand = <Hand at={step.end - 4} x={point.x} y={point.y} />;
        }
        return (
          <div key={i}>
            <PopImage step={step} />
            {step.lift?.map((area, j) => (
              <Lift key={j} step={step} area={area} index={j} />
            ))}
            <Countdown step={step} />
            <Fly step={step} />
            {hand}
            {step.notes?.map((note, j) => (
              <Sticker
                key={note}
                text={note}
                accent={j % 2 === 1}
                from={step.start + 10 + j * 6}
                to={step.end}
                x={1280 - j * 90}
                y={300 + j * 170}
                tilt={j % 2 ? 4 : -4}
              />
            ))}
            {step.stickers?.map((sticker, j) => (
              <Sticker
                key={j}
                {...sticker}
                // Короткий крок не обрізає наліпку: вона встигає прочитатися.
                from={step.start + 4 + j * 8}
                to={Math.max(step.end - 6, step.start + 50)}
              />
            ))}
          </div>
        );
      })}
    </>
  );
};
