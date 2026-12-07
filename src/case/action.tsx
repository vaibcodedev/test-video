// Клік по кнопці розгортає її в панель, товар влітає всередину, сума набігає.
// Інтерфейс намальований заново, тому кожен елемент рухається окремо.
import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  staticFile,
  useCurrentFrame,
} from "remotion";

import {
  CAP,
  fit,
  INK,
  MORPH,
  PAPER,
  Pointer,
  tween,
  useCase,
  widthPerPx,
} from "./kit";
import type { CaseScene } from "./types";

type Action = Extract<CaseScene, { type: "action" }>;

const CLICK = 62;
const PANEL = { x: 1070, y: 110, w: 750, h: 860 };
const BUY = { x: 1180, y: 465, w: 530, h: 150 };

/** Поява рядка інтерфейсу: знизу вгору з прозорості. */
const Rise: React.FC<{
  at: number;
  style: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ at, style, children }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        opacity: tween(frame, at, 16, 0, 1),
        translate: `0 ${tween(frame, at, 28, 50, 0)}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const button: React.CSSProperties = {
  left: 40,
  width: PANEL.w - 80,
  borderRadius: 22,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  fontWeight: 700,
  whiteSpace: "nowrap",
};

const ShopPay: React.FC = () => (
  <>
    <span style={{ fontWeight: 800, letterSpacing: "-0.04em" }}>shop</span>
    <span
      style={{
        marginLeft: 10,
        padding: "0 12px",
        borderRadius: 10,
        background: "#fff",
        color: "#5433EB",
        fontSize: 32,
        lineHeight: "46px",
      }}
    >
      Pay
    </span>
  </>
);

const Contents: React.FC<{ panel: Action["panel"] }> = ({ panel }) => {
  const frame = useCurrentFrame();
  const { accent, onAccent } = useCase();
  const { item, total } = panel;
  const textLeft = item?.image ? 272 : 40;
  const sum = Math.round(tween(frame, CLICK + 58, 46, 0, total?.value ?? 0));
  const money = String(sum).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (
    <>
      <Rise at={CLICK + 26} style={{ left: 40, top: 40, display: "flex" }}>
        <div style={{ fontSize: 60, fontWeight: 800 }}>{panel.title}</div>
        {panel.badge ? (
          <div
            style={{
              width: 60,
              height: 60,
              marginLeft: 22,
              marginTop: 6,
              borderRadius: "50%",
              background: accent,
              color: onAccent,
              fontSize: 34,
              fontWeight: 800,
              textAlign: "center",
              lineHeight: "60px",
              scale: String(
                tween(
                  frame,
                  CLICK + 52,
                  22,
                  0,
                  1,
                  Easing.out(Easing.back(2.4)),
                ),
              ),
            }}
          >
            {panel.badge}
          </div>
        ) : null}
      </Rise>
      {item?.image ? (
        <Rise
          at={CLICK + 30}
          style={{
            left: 40,
            top: 150,
            width: 200,
            height: 200,
            borderRadius: 28,
            background: "#E4E4E9",
          }}
        />
      ) : null}
      {item ? (
        <>
          <Rise at={CLICK + 44} style={{ left: textLeft, top: 160 }}>
            <div style={{ fontSize: 44, fontWeight: 700 }}>{item.name}</div>
          </Rise>
          <Rise at={CLICK + 50} style={{ left: textLeft, top: 225 }}>
            <div style={{ fontSize: 31, color: "#A5A5AA" }}>{item.details}</div>
          </Rise>
          <Rise at={CLICK + 56} style={{ left: textLeft, top: 285 }}>
            <div style={{ fontSize: 42, fontWeight: 800 }}>{item.price}</div>
          </Rise>
        </>
      ) : null}
      {total ? (
        <Rise
          at={CLICK + 54}
          style={{
            left: 40,
            top: 420,
            width: PANEL.w - 80,
            height: 140,
            borderRadius: 28,
            background: "#2E2E32",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 36px",
          }}
        >
          <div style={{ fontSize: 36, color: "#A5A5AA" }}>{total.label}</div>
          <div
            style={{
              fontSize: 68,
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {money} {total.suffix}
          </div>
        </Rise>
      ) : null}
      {panel.primary ? (
        <Rise
          at={CLICK + 72}
          style={{
            ...button,
            top: 600,
            height: 112,
            background: accent,
            color: onAccent,
            fontSize: 40,
          }}
        >
          {panel.primary}
          {/* Один відблиск по головній кнопці наприкінці сцени. */}
          <div
            style={{
              position: "absolute",
              top: -40,
              width: 90,
              height: 200,
              rotate: "22deg",
              background: "rgba(255,255,255,.55)",
              left: tween(frame, CLICK + 120, 44, -160, 820),
            }}
          />
        </Rise>
      ) : null}
      {panel.secondary ? (
        <Rise
          at={CLICK + 80}
          style={{
            ...button,
            top: 732,
            height: 92,
            background: panel.secondary === "shop Pay" ? "#5433EB" : "#2E2E32",
            fontSize: 42,
          }}
        >
          {panel.secondary === "shop Pay" ? <ShopPay /> : panel.secondary}
        </Rise>
      ) : null}
    </>
  );
};

/** Товар вистрибує з кнопки великим і сідає на своє місце в панелі. */
const Flying: React.FC<{ image: string }> = ({ image }) => {
  const frame = useCurrentFrame();
  const out = tween(frame, CLICK + 6, 24, 0, 1);
  const land = tween(frame, CLICK + 30, 36, 0, 1, MORPH);
  const size = 620 * out * (1 - land) + 186 * land;
  const cx = (PANEL.x + PANEL.w / 2) * (1 - land) + (PANEL.x + 140) * land;
  const cy = 520 * (1 - land) + (PANEL.y + 250) * land;
  return (
    <Img
      src={staticFile(image)}
      style={{
        position: "absolute",
        width: size,
        height: size,
        objectFit: "contain",
        left: cx - size / 2,
        top: cy - size / 2,
        opacity: out,
        rotate: `${(1 - land) * -9}deg`,
        filter: `drop-shadow(0 ${30 * (1 - land)}px ${40 * (1 - land)}px rgba(0,0,0,.45))`,
      }}
    />
  );
};

/** Рядок із природними пропорціями літер: ширина й висота великої літери. */
function sizeOf(text: string, maxWidth: number, maxCap: number) {
  const size = fit([text], maxWidth, maxCap / CAP);
  return { size, cap: size * CAP, width: widthPerPx(text) * size };
}

const Word: React.FC<{
  text: string;
  size: number;
  color: string;
  style: React.CSSProperties;
}> = ({ text, size, color, style }) => (
  <div
    style={{
      position: "absolute",
      fontFamily: "Poster",
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1,
      whiteSpace: "nowrap",
      color,
      // Верх великих літер збігається з top.
      marginTop: -size * 0.132,
      ...style,
    }}
  >
    {text}
  </div>
);

export const ActionScene: React.FC<{ scene: Action }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { accent, onAccent } = useCase();
  const open = tween(frame, CLICK + 4, 38, 0, 1, MORPH);
  const mix = (a: number, b: number) => a + (b - a) * open;
  const pressed = frame >= CLICK - 4 && frame < CLICK + 6;

  const title = sizeOf(scene.title, 860, 228);
  const sub = scene.subtitle ? sizeOf(scene.subtitle, 780, 130) : null;
  const barHeight = sub ? sub.cap + 78 : 0;
  const top = (1080 - title.cap - (sub ? 48 + barHeight : 0)) / 2;
  const image = scene.panel.item?.image;

  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Word
        text={scene.title}
        size={title.size}
        color={INK}
        style={{
          left: 100,
          top,
          translate: `0 ${tween(frame, 8, 30, -700, 0)}px`,
        }}
      />
      {sub && scene.subtitle ? (
        <div
          style={{
            position: "absolute",
            left: 100,
            top: top + title.cap + 48,
            width: tween(frame, CLICK, 30, 0, sub.width + 80),
            height: barHeight,
            background: accent,
            overflow: "hidden",
          }}
        >
          <Word
            text={scene.subtitle}
            size={sub.size}
            color={onAccent}
            style={{ left: 40, top: 39 }}
          />
        </div>
      ) : null}
      {/* Хвиля від кліку. */}
      <div
        style={{
          position: "absolute",
          left: BUY.x,
          top: BUY.y,
          width: BUY.w,
          height: BUY.h,
          borderRadius: BUY.h,
          border: `6px solid ${accent}`,
          scale: String(tween(frame, CLICK, 30, 1, 1.7)),
          opacity: frame < CLICK ? 0 : tween(frame, CLICK, 30, 0.9, 0),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: mix(BUY.x, PANEL.x),
          top: mix(BUY.y, PANEL.y),
          width: mix(BUY.w, PANEL.w),
          height: mix(BUY.h, PANEL.h),
          borderRadius: mix(34, 44),
          overflow: "hidden",
          background: accent,
          boxShadow: "0 60px 110px -40px rgba(25,18,5,.55)",
          scale: String(pressed ? 0.95 : tween(frame, 10, 26, 0.6, 1)),
          opacity: tween(frame, 10, 14, 0, 1),
          fontFamily: "Onest",
          color: "#F5F5F5",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 60,
            fontWeight: 800,
            color: onAccent,
            opacity: tween(frame, CLICK + 4, 10, 1, 0),
          }}
        >
          {scene.button}
        </div>
        {/* Темне тло панелі розливається від місця кліку. */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#1D1D20",
            clipPath: `circle(${tween(frame, CLICK + 2, 34, 0, 1250)}px at 66% 56%)`,
          }}
        />
        <div style={{ position: "absolute", width: PANEL.w, height: PANEL.h }}>
          <Contents panel={scene.panel} />
        </div>
      </div>
      {image ? <Flying image={image} /> : null}
      <Pointer
        from={{ x: 1880, y: 1120 }}
        to={{ x: BUY.x + BUY.w * 0.66, y: BUY.y + BUY.h * 0.56 }}
        start={22}
        click={CLICK}
      />
    </AbsoluteFill>
  );
};
