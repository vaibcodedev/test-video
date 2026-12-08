// Стиль «Брутал»: одне вікно проходить розділи з case.json — стискається в пошук, ділиться на
// три, стає телефонами, блоками цифр і табличкою з назвою. Без звуку.
import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import type { Shot } from "../../engine/types";
import { tween } from "../kit";
import {
  BLACK,
  BrutalProvider,
  Fonts,
  Hand,
  LOGO_FONT,
  mix,
  MONO,
  MOVE,
  PAPER,
  Pixels,
  POSTER,
  shotOf,
  Sticker,
  useBrutal,
  WHITE,
} from "./kit";
import {
  Drawer,
  Effects,
  Frame,
  timeline,
  Views,
  viewsOf,
  WINDOW,
  type View,
} from "./page";
import type { BrutalData, BrutalProps, Section } from "./types";

type Of<T extends Section["type"]> = Extract<Section, { type: T }>;

/** Через скільки кадрів після початку пошуку розгортаються підказки. */
const LIST = 92;

// ───── Розклад розділів ─────
type Slot = {
  section: Section;
  start: number;
  length: number;
  index: number;
  /** Кадр, з якого вікно показує вміст цього розділу. */
  shows: number;
  /** Зміна вмісту прикривається заслінкою. */
  shutter: boolean;
};

const SWAP_AT = {
  intro: 0,
  page: 10,
  search: 16,
  columns: 20,
  phones: 20,
  stats: 20,
  logo: 26,
};

function schedule(data: BrutalData, frames: number[]): Slot[] {
  let at = 0;
  const slots = data.sections.map((section, index) => {
    const slot = {
      section,
      index,
      start: at,
      length: frames[index],
      shows: at,
      shutter: false,
    };
    at += frames[index];
    return slot;
  });
  const staged = slots.filter((slot) => slot.section.type !== "intro");
  staged.forEach((slot, i) => {
    const previous = staged[i - 1];
    if (!previous) return;
    // Сторінка після сторінки просто в'їжджає — без заслінки.
    if (slot.section.type === "page" && previous.section.type === "page")
      return;
    slot.shutter = true;
    slot.shows = slot.start + SWAP_AT[slot.section.type];
  });
  return staged;
}

// ───── Блоки ─────
type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  bar: number;
};

const FULL: Box = { ...WINDOW, r: 0 };

function layout(section: Section, i: number): Box {
  const count =
    "items" in section ? Math.max(1, Math.min(3, section.items.length)) : 1;
  const left = (1920 - (count * 520 + (count - 1) * 40)) / 2;
  const column = Math.min(i, count - 1);
  switch (section.type) {
    case "columns":
      return {
        x: left + column * 560,
        y: 164,
        w: 520,
        h: 812,
        r: 0,
        bar: 56,
      };
    case "phones":
      return {
        x: left + 74 + column * 560,
        y: 168,
        w: 372,
        h: 805,
        r: 54,
        bar: 0,
      };
    case "stats":
      return { x: left + column * 560, y: 250, w: 520, h: 470, r: 0, bar: 0 };
    case "search":
      return { x: 310, y: 440, w: 1300, h: 180, r: 0, bar: 0 };
    case "logo":
      return { x: 260, y: 300, w: 1400, h: 420, r: 0, bar: 0 };
    default:
      return FULL;
  }
}

function boxAt(slots: Slot[], frame: number, i: number): Box {
  let box = layout(slots[0].section, i);
  const moves: [number, Box][] = [];
  for (const slot of slots) {
    moves.push([slot.start, layout(slot.section, i)]);
    if (slot.section.type === "search") {
      const height = 130 + slot.section.results.length * 160 + 12;
      moves.push([
        slot.start + LIST,
        { x: 310, y: 190, w: 1300, h: height, r: 0, bar: 0 },
      ]);
    }
  }
  for (const [start, next] of moves.slice(1)) {
    if (frame < start) break;
    const t = tween(frame, start, 38, 0, 1, MOVE);
    box = {
      x: mix(box.x, next.x, t),
      y: mix(box.y, next.y, t),
      w: mix(box.w, next.w, t),
      h: mix(box.h, next.h, t),
      r: mix(box.r, next.r, t),
      bar: mix(box.bar, next.bar, t),
    };
  }
  return box;
}

const current = (slots: Slot[], frame: number) =>
  slots.filter((slot) => frame >= slot.shows).slice(-1)[0] ?? slots[0];

// ───── Вміст розділів ─────
const Search: React.FC<{ section: Of<"search">; start: number }> = ({
  section,
  start,
}) => {
  const frame = useCurrentFrame();
  const { shots, accent, onAccent } = useBrutal();
  const { query } = section;
  const typed = Math.max(
    0,
    Math.min(query.length, Math.floor((frame - start - 24) / 6)),
  );
  const open = tween(frame, start + LIST, 30, 0, 1, MOVE);
  const shot = section.shot ? shotOf(shots, section.shot) : null;
  const selected = section.select ?? 0;
  const hover = start + LIST + section.results.length * 6 + 30;
  return (
    <AbsoluteFill style={{ background: WHITE, fontFamily: MONO, color: BLACK }}>
      <div
        style={{
          height: mix(170, 130, open),
          display: "flex",
          alignItems: "center",
          gap: 30,
          padding: "0 50px",
          fontSize: mix(84, 62, open),
          fontWeight: 800,
          borderBottom: `6px solid ${BLACK}`,
        }}
      >
        <span style={{ color: accent }}>&gt;</span>
        <span style={{ whiteSpace: "pre" }}>{query.slice(0, typed)}</span>
        <span
          style={{
            width: 34,
            height: mix(90, 70, open),
            background: BLACK,
            marginLeft: -20,
          }}
        />
      </div>
      {section.results.map((result, i) => {
        const shown = tween(frame, start + LIST + 10 + i * 6, 18, 0, 1);
        const active = i === selected && frame >= hover;
        return (
          <div
            key={result.name}
            style={{
              height: 160,
              display: "flex",
              alignItems: "center",
              gap: 40,
              padding: "0 50px",
              borderBottom: `4px solid ${BLACK}`,
              background: active ? accent : WHITE,
              color: active ? onAccent : BLACK,
              fontSize: 46,
              fontWeight: 700,
              translate: `${(1 - shown) * 1300}px 0`,
              visibility: shown > 0 ? "visible" : "hidden",
            }}
          >
            {shot && result.thumb ? (
              <div
                style={{
                  width: 118,
                  height: 118,
                  position: "relative",
                  overflow: "hidden",
                  border: `4px solid ${BLACK}`,
                  flex: "none",
                }}
              >
                <Img
                  src={staticFile(shot.file)}
                  style={{
                    position: "absolute",
                    width: shot.width * (110 / result.thumb[2]),
                    maxWidth: "none",
                    left: -result.thumb[0] * (110 / result.thumb[2]),
                    top: -result.thumb[1] * (110 / result.thumb[2]),
                  }}
                />
              </div>
            ) : null}
            <span>{result.name}</span>
            <span style={{ marginLeft: "auto", fontWeight: 800 }}>
              {result.price}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const PhoneScreen: React.FC<{
  item: Of<"phones">["items"][number];
  index: number;
  start: number;
  w: number;
  h: number;
}> = ({ item, index, start, w, h }) => {
  const frame = useCurrentFrame();
  const { shots } = useBrutal();
  const open = tween(frame, start + 70 + index * 14, 28, 0, 1, MOVE);
  const view = (shot: string): View => ({
    at: 0,
    shot,
    x: shotOf(shots, shot).width / 2,
    y: 0,
    zoom: 1,
  });
  const [dx, dy] = {
    left: [-1, 0],
    bottom: [0, 1],
    right: [1, 0],
  }[item.from ?? "bottom"];
  return (
    <>
      <Frame view={view(item.shot)} w={w} h={h} />
      {item.overlay && open > 0 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            translate: `${dx * (1 - open) * 100}% ${dy * (1 - open) * 100}%`,
          }}
        >
          <Frame view={view(item.overlay)} w={w} h={h} />
        </div>
      ) : null}
    </>
  );
};

const StatCard: React.FC<{
  item: Of<"stats">["items"][number];
  index: number;
  start: number;
}> = ({ item, index, start }) => {
  const frame = useCurrentFrame();
  const { accent, onAccent } = useBrutal();
  const number = typeof item.value === "number";
  const text = number
    ? String(Math.round(tween(frame, start + 30, 60, 0, Number(item.value))))
    : String(item.value);
  return (
    <AbsoluteFill
      style={{
        background: index === 1 ? accent : WHITE,
        color: index === 1 ? onAccent : BLACK,
        alignItems: "center",
        justifyContent: "center",
        gap: 26,
      }}
    >
      {item.sprite ? (
        <div
          style={{
            background: WHITE,
            padding: 14,
            border: `5px solid ${BLACK}`,
          }}
        >
          <Pixels name={item.sprite} px={8} />
        </div>
      ) : null}
      <div
        style={{
          fontFamily: POSTER,
          fontWeight: 900,
          fontSize: Math.min(
            220,
            1020 / Math.max(1, String(item.value).length),
          ),
          whiteSpace: "nowrap",
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {text}
      </div>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34 }}>
        {item.label}
      </div>
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ section: Of<"logo">; start: number }> = ({
  section,
  start,
}) => {
  const frame = useCurrentFrame();
  const { accent } = useBrutal();
  return (
    <AbsoluteFill
      style={{
        background: BLACK,
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        color: WHITE,
      }}
    >
      <div
        style={{
          fontFamily: LOGO_FONT,
          fontWeight: 600,
          fontSize: Math.min(140, 1500 / Math.max(1, section.text.length)),
          letterSpacing: "-0.035em",
          lineHeight: 1,
          display: "flex",
          alignItems: "flex-end",
          whiteSpace: "pre",
        }}
      >
        {section.text.slice(
          0,
          Math.max(0, Math.floor((frame - start - 40) / 4)),
        )}
        <span
          style={{
            width: 34,
            height: 34,
            marginLeft: 12,
            marginBottom: 6,
            background: accent,
          }}
        />
      </div>
      <div
        style={{
          fontFamily: MONO,
          fontSize: 36,
          color: accent,
          opacity: frame >= start + 92 ? 1 : 0,
        }}
      >
        {section.line}
      </div>
    </AbsoluteFill>
  );
};

const Content: React.FC<{
  slots: Slot[];
  index: number;
  w: number;
  h: number;
}> = ({ slots, index, w, h }) => {
  const frame = useCurrentFrame();
  const { shots, steps } = useBrutal();
  const slot = current(slots, frame);
  const { section, start } = slot;
  switch (section.type) {
    case "page": {
      if (index > 0) return null;
      // Сусідні розділи-сторінки — одна безперервна камера.
      const group: Slot[] = [slot];
      for (let i = slots.indexOf(slot) - 1; i >= 0; i--) {
        if (slots[i].section.type !== "page") break;
        group.unshift(slots[i]);
      }
      const timed = group.flatMap((item) =>
        timeline(
          item.section as Of<"page">,
          item.start,
          steps[item.index],
          shots,
        ),
      );
      return (
        <>
          <Views list={viewsOf(timed)} w={w} h={h} />
          <Drawer steps={timed.filter((step) => step.start >= start)} w={w} />
        </>
      );
    }
    case "search":
      return index === 0 ? <Search section={section} start={start} /> : null;
    case "columns": {
      const item = section.items[index];
      if (!item) return null;
      const shot = shotOf(shots, item.shot);
      return (
        <Frame
          view={{
            at: 0,
            shot: item.shot,
            x: item.x ?? shot.width / 4,
            y: item.y ?? 520,
            zoom: shot.width >= 600 ? 2.1 : 1,
          }}
          w={w}
          h={h}
        />
      );
    }
    case "phones": {
      const item = section.items[index];
      return item ? (
        <PhoneScreen item={item} index={index} start={start} w={w} h={h} />
      ) : null;
    }
    case "stats": {
      const item = section.items[index];
      return item ? <StatCard item={item} index={index} start={start} /> : null;
    }
    case "logo":
      return index === 0 ? <Logo section={section} start={start} /> : null;
    default:
      return null;
  }
};

/** Акцентна заслінка з чорними краями проїжджає вікном зліва направо. */
const Shutter: React.FC<{ slots: Slot[] }> = ({ slots }) => {
  const frame = useCurrentFrame();
  const { accent } = useBrutal();
  const slot = slots.find(
    (item) => item.shutter && Math.abs(frame - item.shows) <= 16,
  );
  if (!slot) return null;
  const at = slot.shows;
  const x =
    frame < at
      ? tween(frame, at - 16, 16, -101, 0, Easing.in(Easing.cubic))
      : tween(frame, at, 16, 0, 101, Easing.out(Easing.cubic));
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: accent,
        borderLeft: `10px solid ${BLACK}`,
        borderRight: `10px solid ${BLACK}`,
        translate: `${x}% 0`,
      }}
    />
  );
};

function urlAt(slots: Slot[], steps: number[][], frame: number, index: number) {
  const slot = current(slots, frame);
  const { section } = slot;
  if (section.type === "columns") return section.items[index]?.url ?? "";
  if (section.type !== "page") return "";
  let url = section.url ?? "/";
  let at = slot.start;
  section.steps.forEach((step, i) => {
    if (frame >= at && step.url) url = step.url;
    at += steps[slot.index][i];
  });
  return url;
}

const Block: React.FC<{ slots: Slot[]; index: number }> = ({
  slots,
  index,
}) => {
  const frame = useCurrentFrame();
  const { data, steps, accent } = useBrutal();
  const box = boxAt(slots, frame, index);
  const rise = tween(frame, slots[0].start, 30, 0, 1);
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: box.r,
        border: `6px solid ${BLACK}`,
        boxShadow: `16px 16px 0 ${BLACK}`,
        background: WHITE,
        overflow: "hidden",
        translate: `0 ${(1 - rise) * 900}px`,
        zIndex: 3 - index,
      }}
    >
      <div
        style={{
          height: box.bar,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "0 20px",
          borderBottom: box.bar > 1 ? `6px solid ${BLACK}` : undefined,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 24,
          color: BLACK,
          whiteSpace: "nowrap",
        }}
      >
        {[accent, WHITE, BLACK].map((color, i) => (
          <span
            key={i}
            style={{
              width: 18,
              height: 18,
              background: color,
              border: `3px solid ${BLACK}`,
              flex: "none",
            }}
          />
        ))}
        <span style={{ marginLeft: 12 }}>
          {data.brand}
          {urlAt(slots, steps, frame, index)}
        </span>
      </div>
      <div
        style={{
          position: "relative",
          width: box.w - 12,
          height: box.h - box.bar - 12,
          overflow: "hidden",
        }}
      >
        <Content
          slots={slots}
          index={index}
          w={box.w - 12}
          h={box.h - box.bar - 12}
        />
        <Shutter slots={slots} />
      </div>
    </div>
  );
};

const Heading: React.FC<{ slots: Slot[] }> = ({ slots }) => {
  const frame = useCurrentFrame();
  const { accent } = useBrutal();
  const titled = slots.filter((slot) => "title" in slot.section);
  const index = titled.filter((slot) => frame >= slot.start).length - 1;
  if (index < 0) return null;
  const slot = titled[index];
  const roll = tween(frame, slot.start, 22, 0, 1, MOVE);
  const logo = slots.find((item) => item.section.type === "logo");
  const gone = logo ? tween(frame, logo.start, 20, 0, 1, MOVE) : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 140,
        top: 40,
        height: 86,
        display: "flex",
        gap: 24,
        alignItems: "center",
        translate: `0 ${-gone * 160}px`,
        zIndex: 8,
      }}
    >
      <div
        style={{
          background: BLACK,
          color: accent,
          fontFamily: MONO,
          fontWeight: 800,
          fontSize: 40,
          padding: "14px 22px",
        }}
      >
        {String(index + 1).padStart(2, "0")}
      </div>
      <div style={{ height: 86, overflow: "hidden" }}>
        <div
          style={{
            fontFamily: POSTER,
            fontWeight: 900,
            fontSize: 86,
            lineHeight: "86px",
            whiteSpace: "nowrap",
            color: BLACK,
            translate: `0 ${(1 - roll) * 100}%`,
          }}
        >
          {"title" in slot.section ? slot.section.title : ""}
        </div>
      </div>
    </div>
  );
};

const Ticker: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  const { data, accent } = useBrutal();
  const items = data.ticker ?? [];
  if (!items.length || frame < from) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        bottom: 0,
        width: 1920,
        height: 60,
        background: BLACK,
        overflow: "hidden",
        zIndex: 8,
      }}
    >
      <div
        style={{
          display: "flex",
          whiteSpace: "nowrap",
          translate: `${-(frame - from) * 2}px 0`,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 28,
          lineHeight: "60px",
          color: PAPER,
        }}
      >
        {Array.from({ length: 6 }, () => items)
          .flat()
          .map((item, i) => (
            <span key={i} style={{ display: "flex" }}>
              <span style={{ padding: "0 30px" }}>{item}</span>
              <span style={{ color: accent }}>✦</span>
            </span>
          ))}
      </div>
    </div>
  );
};

/** Слова-блоки падають одне на одне й роз'їжджаються. */
const Intro: React.FC<{ section: Of<"intro">; length: number }> = ({
  section,
  length,
}) => {
  const frame = useCurrentFrame();
  const { accent, onAccent } = useBrutal();
  const leaveAt = length - 6;
  if (frame >= length + 52) return null;
  const looks = [
    { color: WHITE, ink: BLACK, x: -26, tilt: -2 },
    { color: BLACK, ink: PAPER, x: 34, tilt: 1.5 },
    { color: accent, ink: onAccent, x: -10, tilt: -1.5 },
  ];
  const longest = Math.max(...section.words.map((word) => word.length), 1);
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        paddingBottom: 40,
      }}
    >
      {section.words.slice(0, 3).map((word, i) => {
        const look = looks[i];
        const drop = tween(frame, 6 + i * 14, 18, 1, 0, MOVE);
        const leave = tween(frame, leaveAt + i * 4, 26, 0, 1, MOVE);
        return (
          <div
            key={word}
            style={{
              background: look.color,
              color: look.ink,
              border: `8px solid ${BLACK}`,
              boxShadow: `20px 20px 0 ${BLACK}`,
              padding: "6px 60px 14px",
              fontFamily: POSTER,
              fontWeight: 900,
              // Довге слово зменшується, щоб наліпки не налазили на блоки.
              fontSize: Math.min(250, 1760 / longest),
              lineHeight: 1,
              whiteSpace: "nowrap",
              rotate: `${look.tilt}deg`,
              translate: `${look.x + (i % 2 ? 1 : -1) * leave * 1900}px ${-drop * 900}px`,
              visibility: frame >= 6 + i * 14 ? "visible" : "hidden",
            }}
          >
            {word}
          </div>
        );
      })}
      <Sticker from={52} to={leaveAt - 2} x={250} y={170} sprite="star" />
      <Sticker
        from={60}
        to={leaveAt - 2}
        x={1520}
        y={760}
        tilt={8}
        sprite="bolt"
        accent
      />
      {section.sticker ? (
        <Sticker
          from={68}
          to={leaveAt - 2}
          x={1480}
          y={190}
          tilt={7}
          text={section.sticker}
        />
      ) : null}
    </AbsoluteFill>
  );
};

const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  const { data, frames, steps, shots } = useBrutal();
  const slots = schedule(data, frames);
  const intro = data.sections[0]?.type === "intro" ? data.sections[0] : null;
  const splits = (slot: Slot) => "items" in slot.section;
  // Бічні блоки існують, поки розділ на три частини (і поки злипається назад).
  const side = slots.some(
    (slot, i) =>
      (splits(slot) &&
        frame >= slot.start &&
        frame < slot.start + slot.length) ||
      (i > 0 &&
        splits(slots[i - 1]) &&
        !splits(slot) &&
        frame >= slot.start &&
        frame < slot.start + 40),
  );
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {slots.length ? <Block slots={slots} index={0} /> : null}
      {side ? (
        <>
          <Block slots={slots} index={1} />
          <Block slots={slots} index={2} />
        </>
      ) : null}
      {slots.length ? <Heading slots={slots} /> : null}
      {slots.map((slot) => {
        const { section, start, length } = slot;
        const own =
          "stickers" in section
            ? (section.stickers ?? []).map((sticker, i) => (
                <Sticker
                  key={i}
                  {...sticker}
                  from={start + (sticker.delay ?? 44 + i * 30)}
                  to={start + length - 8}
                />
              ))
            : null;
        if (section.type === "page")
          return (
            <div key={slot.index}>
              <Effects
                steps={timeline(section, start, steps[slot.index], shots)}
              />
              {own}
            </div>
          );
        if (section.type === "search") {
          const click = start + length - 6;
          return (
            <div key={slot.index}>
              <Hand
                at={click}
                x={1180}
                y={190 + 130 + (section.select ?? 0) * 160 + 80}
              />
              {own}
            </div>
          );
        }
        return <div key={slot.index}>{own}</div>;
      })}
      {intro ? <Intro section={intro} length={frames[0]} /> : null}
      <Ticker from={slots[0]?.start ?? 0} />
    </AbsoluteFill>
  );
};

export const BrutalVideo: React.FC<BrutalProps> = (props) => (
  <BrutalProvider value={props}>
    <Fonts id={props.id}>
      <Stage />
    </Fonts>
  </BrutalProvider>
);

// ───── Петля для сітки портфоліо: колода вікон, верхнє відлітає, наступне стає на його місце ─────
/** Скільки кадрів (30 fps) припадає на один екран і скільки з них триває перекладання. */
const HOLD = 40;
const FLIP = 15;

/** Екрани колоди: з cover.screens, інакше — широкі сторінки, які показує ролик. */
export function coverScreens(
  data: BrutalData,
  shots: Record<string, Shot>,
): string[] {
  const wide = (name: string) => (shots[name]?.width ?? 0) >= 600;
  const shown = data.sections.flatMap((section) =>
    section.type === "page" ? section.steps.map((step) => step.shot) : [],
  );
  const list =
    data.cover?.screens ??
    [...new Set([data.cover?.desktop ?? "", ...shown])].filter(wide);
  const names = (list.length ? list : Object.keys(shots)).slice(0, 6);
  // Менше чотирьох карток — задня з'являлася б на очах: повторюємо коло.
  const deck = [...names];
  while (deck.length && deck.length < 4) deck.push(...names);
  return deck;
}

export const coverFrames = (data: BrutalData, shots: Record<string, Shot>) =>
  Math.max(1, coverScreens(data, shots).length) * HOLD;

const panel: React.CSSProperties = {
  position: "absolute",
  overflow: "hidden",
  border: `6px solid ${BLACK}`,
  boxShadow: `16px 16px 0 ${BLACK}`,
  background: WHITE,
};

/** Знімок сторінки згори, без прокрутки. */
const Screen: React.FC<{ name: string; w: number; h: number }> = ({
  name,
  w,
  h,
}) => {
  const { shots } = useBrutal();
  return (
    <div style={{ position: "relative", width: w, height: h }}>
      <Frame
        view={{
          at: 0,
          shot: name,
          x: shotOf(shots, name).width / 2,
          y: 0,
          zoom: 1,
        }}
        w={w}
        h={h}
      />
    </div>
  );
};

const Card: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { data, shots, accent } = useBrutal();
  const screens = coverScreens(data, shots);
  const phones = (
    data.cover?.phones ??
    Object.keys(shots).filter((name) => shots[name].width < 600)
  ).slice(0, 4);
  // Зсув на пів кроку: нульовий кадр (картинка-прев'ю) — спокійна колода.
  const time = (frame + 12) % durationInFrames;
  const step = Math.floor(time / HOLD);
  const flip = tween(time - step * HOLD, HOLD - FLIP, FLIP, 0, 1, MOVE);

  const width = phones.length ? 1140 : 1200;
  const inner = { w: width - 12, h: Math.round((width - 12) / 1.6) };
  const left = phones.length ? 90 : 156;
  const sprites = ["star", "heart", "bolt", "check"] as const;

  return (
    <AbsoluteFill style={{ background: accent, overflow: "hidden" }}>
      {screens.map((name, i) => {
        const order = (i - step + screens.length) % screens.length;
        const front = order === 0;
        // Глибше другої картки всі лежать одна під одною й не видні.
        const depth = front ? 0 : Math.min(2, order - flip);
        const out = front ? flip : 0;
        return (
          <div
            key={i}
            style={{
              ...panel,
              left: left + depth * 46 - out * 1750,
              top: 160 - depth * 46 + out * 120,
              width,
              height: inner.h + 52 + 12,
              rotate: `${depth * (depth > 1 ? -0.4 : 1.1) - out * 14}deg`,
              scale: String(1 - depth * 0.035),
              zIndex: screens.length - order,
            }}
          >
            <div
              style={{
                height: 52,
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "0 20px",
                borderBottom: `6px solid ${BLACK}`,
                boxSizing: "border-box",
              }}
            >
              {[accent, WHITE, BLACK].map((color, j) => (
                <span
                  key={j}
                  style={{
                    width: 18,
                    height: 18,
                    background: color,
                    border: `3px solid ${BLACK}`,
                  }}
                />
              ))}
            </div>
            <Screen name={name} w={inner.w} h={inner.h} />
          </div>
        );
      })}
      {phones.length ? (
        <div
          style={{
            ...panel,
            left: 1200,
            top: 260,
            width: 332,
            height: 680,
            borderRadius: 50,
            zIndex: screens.length + 1,
          }}
        >
          {/* Телефон міняє екран разом із колодою: новий виїжджає знизу. */}
          {[0, 1].map((next) => (
            <div
              key={next}
              style={{
                position: "absolute",
                inset: 0,
                translate: `0 ${next ? (1 - flip) * 100 : 0}%`,
              }}
            >
              <Screen
                name={phones[(step + next) % phones.length]}
                w={320}
                h={668}
              />
            </div>
          ))}
        </div>
      ) : null}
      <div style={{ position: "absolute", zIndex: screens.length + 2 }}>
        <Pop
          time={time - step * HOLD}
          name={sprites[step % sprites.length]}
          left={step % 2 ? 50 : left + width - 60}
          top={step % 2 ? 780 : 60}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Спрайт вискакує «кадрами» після зміни екрана й ховається перед наступною. */
const Pop: React.FC<{
  time: number;
  name: "star" | "heart" | "bolt" | "check";
  left: number;
  top: number;
}> = ({ time, name, left, top }) => {
  const sizes = [0.5, 1.2, 0.92, 1];
  const end = HOLD - FLIP;
  if (time < 2 || time >= end + 4) return null;
  const scale =
    time >= end ? 0.6 : sizes[Math.min(3, Math.floor((time - 2) / 2))];
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        padding: 20,
        background: WHITE,
        border: `6px solid ${BLACK}`,
        boxShadow: `10px 10px 0 ${BLACK}`,
        scale: String(scale),
        rotate: "-8deg",
      }}
    >
      <Pixels name={name} px={11} />
    </div>
  );
};

export const BrutalCover: React.FC<BrutalProps> = (props) => (
  <BrutalProvider value={props}>
    <Card />
  </BrutalProvider>
);
