// Сцени стилю «Типографіка». Дія з кнопкою — окремо в action.tsx.
import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { ShotView } from "../engine/components/ShotView";
import {
  BEAT,
  Camera,
  CAP,
  fit,
  Grid,
  IN_OUT,
  INK,
  Letters,
  PAPER,
  Pointer,
  PUSH,
  tween,
  useCase,
  useShot,
  widthPerPx,
} from "./kit";
import type { CaseScene, Tile } from "./types";

type Of<T extends CaseScene["type"]> = Extract<CaseScene, { type: T }>;

// ───── Слова прокручуються на темному тлі ─────
export const WordsScene: React.FC<{ scene: Of<"words"> }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { accent } = useCase();
  const size = fit(
    scene.words.map((word) => `${word}.`),
    1700,
    400,
  );
  // Позиція стрічки: тримається на слові, потім плавно їде до наступного.
  let position = 0;
  for (let i = 1; i < scene.words.length; i++)
    position += tween(
      frame,
      i * BEAT - 12,
      18,
      0,
      1,
      Easing.inOut(Easing.cubic),
    );
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      {scene.words.map((word, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 540 - size / 2 - 10 + (i - position) * 430,
            textAlign: "center",
            fontFamily: "Poster",
            fontWeight: 900,
            fontSize: size,
            lineHeight: 1,
            whiteSpace: "nowrap",
            color: PAPER,
            opacity: Math.max(0.12, 1 - Math.abs(i - position) * 0.88),
          }}
        >
          {word}
          <span style={{ color: accent }}>.</span>
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ───── Плакат: колажна рамка, слова по буквах, печатка ─────
const stripes = (a: string, b: string) =>
  `repeating-linear-gradient(45deg, ${a} 0 22px, ${b} 22px 44px)`;
const dots = (dot: string, bg: string) =>
  `radial-gradient(${dot} 8px, transparent 9px) 0 0 / 46px 46px, ${bg}`;

const Collage: React.FC = () => {
  const frame = useCurrentFrame();
  const { accent } = useCase();
  // x, y, ширина, висота, звідки виїжджає, заливка
  const pieces: [number, number, number, number, number, number, string][] = [
    [0, 0, 250, 330, -300, 0, INK],
    [54, 94, 142, 142, -300, 0, accent],
    [0, 330, 250, 300, -300, 0, stripes(PAPER, accent)],
    [0, 630, 250, 450, 0, 500, dots(INK, PAPER)],
    [1670, 0, 250, 250, 0, -300, dots(PAPER, INK)],
    [1670, 250, 250, 150, 300, 0, PAPER],
    [1670, 750, 250, 330, 300, 0, stripes(INK, accent)],
  ];
  return (
    <>
      {pieces.map(([x, y, w, h, fromX, fromY, background], i) => {
        const rest = tween(frame, 8 + i * 4, 30, 1, 0);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: w,
              height: h,
              background,
              borderRadius: i === 1 ? "50%" : 0,
              translate: `${fromX * rest}px ${fromY * rest}px`,
            }}
          />
        );
      })}
    </>
  );
};

/** Зубчаста печатка з текстом по колу. */
const Seal: React.FC<{ size: number; text: string; center: string }> = ({
  size,
  text,
  center,
}) => {
  const frame = useCurrentFrame();
  const { accent, onAccent } = useCase();
  const teeth = 36;
  const points = Array.from({ length: teeth * 2 }, (_, i) => {
    const angle = (i / (teeth * 2)) * Math.PI * 2;
    const radius = i % 2 ? 91 : 100;
    return `${100 + Math.cos(angle) * radius},${100 + Math.sin(angle) * radius}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox="0 0 200 200">
      <g
        style={{ rotate: `${frame * 0.35}deg`, transformOrigin: "100px 100px" }}
      >
        <polygon points={points} fill={INK} />
        <path
          id="ring"
          d="M100,100 m-70,0 a70,70 0 1,1 140,0 a70,70 0 1,1 -140,0"
          fill="none"
        />
        <text
          fill={PAPER}
          style={{ fontFamily: "Poster", fontWeight: 800, fontSize: 24 }}
        >
          <textPath href="#ring" textLength={436} lengthAdjust="spacing">
            {/* Коротка назва повторюється, щоб коло не вийшло розрідженим. */}
            {text.length < 18 ? `${text} · ${text} · ` : `${text} · `}
          </textPath>
        </text>
      </g>
      <circle cx={100} cy={100} r={54} fill={accent} />
      <text
        x={100}
        y={119}
        textAnchor="middle"
        fill={onAccent}
        style={{
          fontFamily: "Poster",
          fontWeight: 900,
          fontSize: fit([center], 96, 54),
        }}
      >
        {center}
      </text>
    </svg>
  );
};

export const PosterScene: React.FC<{ scene: Of<"poster"> }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { accent, onAccent, alt } = useCase();
  // Усі рядки однієї ширини: висота кожного випливає з його довжини.
  const ratios = scene.lines.map((line) => widthPerPx(line) / CAP);
  const gaps = 34 * (scene.lines.length - 1);
  const width = Math.min(
    1245,
    (940 - gaps) / ratios.reduce((sum, ratio) => sum + 1 / ratio, 0),
  );
  const caps = ratios.map((ratio) => width / ratio);
  const height = caps.reduce((sum, cap) => sum + cap, gaps);
  let top = (1080 - height) / 2;
  return (
    <AbsoluteFill style={{ background: accent }}>
      <Grid color={INK} />
      <Collage />
      <Camera>
        {scene.lines.map((line, i) => {
          const y = top;
          top += caps[i] + 34;
          return (
            <Letters
              key={i}
              text={line}
              top={y}
              cap={caps[i]}
              color={i % 2 ? alt : onAccent}
              at={6 + i * 12}
            />
          );
        })}
        {scene.seal ? (
          <div
            style={{
              position: "absolute",
              left: 1598,
              top: 430,
              scale: String(tween(frame, BEAT * 1.5, 20, 0, 1)),
              rotate: `${tween(frame, BEAT * 1.5, 30, -90, -8)}deg`,
            }}
          >
            <Seal size={280} {...scene.seal} />
          </div>
        ) : null}
      </Camera>
    </AbsoluteFill>
  );
};

// ───── Варіанти: курсор вибирає кружок, товар повертається, новий колір розливається ─────
const SWAP = BEAT * 2;
const DOT = { x: 150, y: 820, size: 92, gap: 40 };
const dotCenter = (index: number) => ({
  x: DOT.x + index * (DOT.size + DOT.gap) + DOT.size / 2,
  y: DOT.y + DOT.size / 2,
});

/** Світлий відтінок кольору варіанта для тла. */
function tint(hex: string): string {
  const mix = [1, 3, 5].map((at) => {
    const base = parseInt(PAPER.slice(at, at + 2), 16);
    const value = parseInt(hex.slice(at, at + 2), 16);
    return Math.round(base * 0.78 + value * 0.22)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${mix.join("")}`;
}

export const VariantsScene: React.FC<{ scene: Of<"variants"> }> = ({
  scene,
}) => {
  const frame = useCurrentFrame();
  /** Номери кружків, у яких є картинка: тільки їх можна вибрати. */
  const choices = scene.items.flatMap((item, i) => (item.image ? [i] : []));
  const swaps = choices.length - 1;
  const done = Math.min(swaps, Math.max(0, Math.floor(frame / SWAP)));
  const turned = Math.min(swaps, Math.max(0, Math.floor((frame - 16) / SWAP)));
  const turning = done > 0 && frame < done * SWAP + 16;
  const angle = turning
    ? tween(frame, done * SWAP, 16, 0, 90, Easing.in(Easing.cubic))
    : done > 0
      ? tween(frame, done * SWAP + 16, 30, -90, 0, Easing.out(Easing.cubic))
      : 0;

  const lines = scene.title.split("\n");
  const size = Math.min(fit(lines, 760, 220), 720 / (lines.length * 1.08));

  const layer = (index: number) => {
    const item = scene.items[index];
    return (
      <AbsoluteFill style={{ background: item.background ?? tint(item.color) }}>
        <div
          style={{
            position: "absolute",
            left: DOT.x - 8,
            top: 70,
            fontFamily: "Poster",
            fontWeight: 900,
            fontSize: size,
            lineHeight: 1.08,
            whiteSpace: "pre",
            color: INK,
          }}
        >
          {scene.title}
        </div>
        <div
          style={{
            position: "absolute",
            left: DOT.x,
            top: DOT.y + DOT.size + 34,
            fontFamily: "Poster",
            fontWeight: 700,
            fontSize: 60,
            color: INK,
          }}
        >
          {item.name}
        </div>
      </AbsoluteFill>
    );
  };

  const target = dotCenter(choices[done]);
  const open = tween(
    frame,
    done * SWAP,
    36,
    0,
    2300,
    Easing.inOut(Easing.cubic),
  );
  let ring = choices[0] * (DOT.size + DOT.gap);
  for (let i = 1; i <= swaps; i++)
    ring += tween(
      frame,
      i * SWAP - 6,
      20,
      0,
      (choices[i] - choices[i - 1]) * (DOT.size + DOT.gap),
    );

  return (
    <AbsoluteFill>
      {layer(choices[Math.max(0, done - 1)])}
      {done > 0 ? (
        <AbsoluteFill
          style={{
            clipPath: `circle(${open}px at ${target.x}px ${target.y}px)`,
          }}
        >
          {layer(choices[done])}
        </AbsoluteFill>
      ) : null}
      <Img
        src={staticFile(scene.items[choices[turned]].image ?? "")}
        style={{
          position: "absolute",
          left: 909,
          top: 60,
          width: 900,
          height: 960,
          objectFit: "contain",
          translate: `0 ${tween(frame, 0, 40, 160, 0)}px`,
          transform: `perspective(2200px) rotateY(${angle}deg)`,
          filter: "drop-shadow(0 50px 60px rgba(20,20,30,.35))",
        }}
      />
      {scene.items.map((item, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: DOT.x + i * (DOT.size + DOT.gap),
            top: DOT.y,
            width: DOT.size,
            height: DOT.size,
            borderRadius: "50%",
            background: item.color,
            boxShadow: "0 8px 20px rgba(20,20,30,.22)",
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: DOT.x - 8 + ring,
          top: DOT.y - 8,
          width: DOT.size + 16,
          height: DOT.size + 16,
          borderRadius: "50%",
          border: `6px solid ${INK}`,
        }}
      />
      {choices.slice(1).map((choice, i) => {
        const at = (i + 1) * SWAP;
        if (frame < at - 48 || frame > at + 24) return null;
        const to = dotCenter(choice);
        return (
          <Pointer
            key={i}
            from={{ x: 760, y: 1120 }}
            to={{ x: to.x + 8, y: to.y + 10 }}
            start={at - 48}
            click={at - 4}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ───── Сторінка сайту ─────
const WINDOW = { width: 1700, height: 900 };

const Title: React.FC<{ text: string; color: string; top: number }> = ({
  text,
  color,
  top,
}) => (
  <Letters
    text={text}
    top={top}
    cap={fit([text], 1700, 220) * CAP}
    color={color}
    at={8}
  />
);

export const ScreenScene: React.FC<{
  scene: Of<"screen">;
  onColor: boolean;
}> = ({ scene, onColor }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { accent, onAccent, siteColor } = useCase();
  const before = useShot(scene.shot);
  const after = useShot(scene.after ?? scene.shot);
  const scale = WINDOW.width / before.width;
  const cap = fit([scene.title], 1700, 220) * CAP;
  const clamp = (value: number) =>
    Math.min(
      Math.max(value, 0),
      Math.max(before.height * scale - WINDOW.height, 0),
    );

  const spot = (name: string) => {
    const rect = before.hotspots[name];
    if (!rect)
      throw new Error(`У знімку «${scene.shot}» немає елемента «${name}».`);
    return rect;
  };
  const click = scene.click ? spot(scene.click) : null;
  const at = BEAT * 2 + PUSH;
  let scroll: number;
  if (click) scroll = clamp((click.y + click.h / 2) * scale - 360);
  else {
    const end = scene.focus ? spot(scene.focus).y * scale - 60 : 420;
    scroll = tween(frame, 40, durationInFrames, 0, clamp(end), IN_OUT);
  }
  const x = click ? (click.x + click.w / 2) * scale : 0;
  const y = click ? (click.y + click.h / 2) * scale - scroll : 0;
  const top = 70 + cap + 60;

  return (
    <AbsoluteFill style={{ background: onColor ? accent : PAPER }}>
      <Title text={scene.title} color={onColor ? onAccent : INK} top={70} />
      <div
        style={{
          position: "absolute",
          left: (1920 - WINDOW.width) / 2,
          top,
          ...WINDOW,
          borderRadius: 28,
          overflow: "hidden",
          background: siteColor,
          boxShadow: "0 50px 100px -30px rgba(25,18,5,.5)",
          translate: `0 ${tween(frame, 8, 36, 900, 0)}px`,
        }}
      >
        <ShotView
          shot={click && frame >= at ? after : before}
          {...WINDOW}
          scroll={scroll}
          pinTop={null}
          pinBottom={null}
        />
        {click ? (
          <Pointer
            from={{ x: x > 1200 ? x - 500 : x + 500, y: y + 400 }}
            to={{ x, y }}
            start={at - 44}
            click={at}
          />
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ───── Телефони ─────
export const PhonesScene: React.FC<{
  scene: Of<"phones">;
  onColor: boolean;
}> = ({ scene, onColor }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { accent, onAccent, shots } = useCase();
  const names = scene.shots.slice(0, 3);
  const width = 480;
  const left = (1920 - (names.length * width + (names.length - 1) * 60)) / 2;
  const inner = width - 28;
  const height = (inner * 844) / 390;
  return (
    <AbsoluteFill style={{ background: onColor ? accent : PAPER }}>
      <Title text={scene.title} color={onColor ? onAccent : INK} top={70} />
      {names.map((name, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: left + i * (width + 60),
            top: names.length === 3 && i === 1 ? 330 : 410,
            width,
            height: height + 28,
            borderRadius: 72,
            background: INK,
            boxShadow: "0 50px 100px -30px rgba(25,18,5,.5)",
            translate: `0 ${
              tween(frame, 12 + i * 8, 44, 800, 0) -
              tween(frame, 60, durationInFrames, 0, 60, IN_OUT)
            }px`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 14,
              top: 14,
              width: inner,
              height,
              borderRadius: 58,
              overflow: "hidden",
            }}
          >
            <ShotView
              shot={shots[name]}
              width={inner}
              height={height}
              pinTop={null}
              pinBottom={null}
            />
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ───── Стіна сторінок ─────
const TILE = { w: 640, h: 400, gap: 32 };

/** Без tiles — по кілька фрагментів кожної широкої сторінки. */
function useTiles(tiles?: Tile[]): Tile[] {
  const { shots } = useCase();
  if (tiles?.length) return tiles;
  const names = Object.keys(shots);
  const wide = names.filter((name) => shots[name].width >= 600);
  const source = wide.length ? wide : names;
  return [0, 900, 1800, 2700].flatMap((offset) =>
    source
      .filter((name) => offset === 0 || offset + 900 <= shots[name].height)
      .map((name): Tile => [name, offset]),
  );
}

export const Tiles: React.FC<{ tiles?: Tile[]; shift: number }> = ({
  tiles,
  shift,
}) => {
  const { shots } = useCase();
  const all = useTiles(tiles);
  return (
    <div
      style={{
        position: "absolute",
        left: -380,
        top: -520,
        display: "flex",
        gap: TILE.gap,
        rotate: "-9deg",
      }}
    >
      {[0, 1, 2, 3].map((c) => {
        const column = [0, 1, 2, 3].map((i) => all[(c * 4 + i) % all.length]);
        return (
          <div
            key={c}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: TILE.gap,
              translate: `0 ${(c % 2 ? 1 : -1) * shift}px`,
            }}
          >
            {[...column, ...column].map(([name, offset], i) => (
              <div
                key={i}
                style={{
                  width: TILE.w,
                  height: TILE.h,
                  borderRadius: 18,
                  overflow: "hidden",
                  background: INK,
                  boxShadow: "0 30px 60px -24px rgba(60,30,0,.55)",
                }}
              >
                <Img
                  src={staticFile(shots[name].file)}
                  style={{
                    width: TILE.w,
                    display: "block",
                    translate: `0 ${-offset * (TILE.w / shots[name].width)}px`,
                  }}
                />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};

export const WallScene: React.FC<{ scene: Of<"wall"> }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { accent } = useCase();
  const lines = scene.title.split("\n");
  // Крапка в кінці назви фарбується в колір проєкту.
  const dot = scene.title.endsWith(".");
  return (
    <AbsoluteFill style={{ background: accent, overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: String(tween(frame, 0, 120, 1.14, 1)) }}>
        <Tiles tiles={scene.tiles} shift={frame * 1.5 - 130} />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 90,
          bottom: 90,
          background: INK,
          color: PAPER,
          padding: "26px 60px 40px",
          fontFamily: "Poster",
          fontWeight: 900,
          fontSize: fit(lines, 1000, 190),
          lineHeight: 1.02,
          whiteSpace: "pre",
          boxShadow: "0 40px 80px -30px rgba(0,0,0,.6)",
          translate: `${tween(frame, 36, 34, -1300, 0)}px 0`,
        }}
      >
        {dot ? scene.title.slice(0, -1) : scene.title}
        {dot ? <span style={{ color: accent }}>.</span> : null}
      </div>
    </AbsoluteFill>
  );
};

// ───── Фінал: чиста назва й стек, без декору на тлі (тло дають стрічки переходу) ─────
export const EndScene: React.FC<{ scene: Of<"end"> }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { accent, onAccent } = useCase();
  return (
    <Camera>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div
          style={{
            position: "absolute",
            fontFamily: "Poster",
            fontWeight: 900,
            fontSize: fit([scene.title], 1700, 330),
            lineHeight: 1,
            whiteSpace: "nowrap",
            color: PAPER,
            opacity: tween(frame, PUSH, 14, 0, 1),
            scale: String(tween(frame, PUSH, 28, 1.12, 1)),
          }}
        >
          {scene.title}
        </div>
        {scene.line ? (
          <div
            style={{
              position: "absolute",
              top: 710,
              background: accent,
              color: onAccent,
              fontFamily: "Poster",
              fontWeight: 800,
              fontSize: fit([scene.line], 1700, 62),
              whiteSpace: "nowrap",
              padding: "6px 36px 10px",
              opacity: tween(frame, 48, 18, 0, 1),
              translate: `0 ${tween(frame, 48, 26, 60, 0)}px`,
            }}
          >
            {scene.line}
          </div>
        ) : null}
      </AbsoluteFill>
    </Camera>
  );
};
