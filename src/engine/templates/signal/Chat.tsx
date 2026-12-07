import type React from "react";
import { Fragment } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

import { Sfx } from "../../components/Sfx";
import { ramp } from "../../motion";
import { useTheme } from "../../project";
import type { ChatScene, SceneProps } from "../../types";
import { Atmosphere, Network, Ring, SideHeading, Stage } from "./parts";
import { type Cam, mix } from "./space";

const PHONE = { x: 1100, y: 90, w: 620, h: 900 };
const START = 24;
const TAIL = 40;
const LINEAR = (t: number) => t;

type RowProps = {
  /** 0…1: рядок розкривається на свою висоту й зсуває старші повідомлення вгору. */
  readonly size: number;
  readonly align: "flex-start" | "flex-end" | "stretch";
  readonly children: React.ReactNode;
};

// Висота рядка невідома наперед: частка fr у сітці дає рівно цю частку висоти вмісту.
const Row: React.FC<RowProps> = ({ size, align, children }) => (
  <div
    style={{ display: "grid", gridTemplateRows: `${size}fr`, flexShrink: 0 }}
  >
    <div style={{ minHeight: 0, overflow: size < 1 ? "hidden" : "visible" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: align,
          paddingTop: 14,
        }}
      >
        {children}
      </div>
    </div>
  </div>
);

/** Листування: вікно чату висить у глибині, повідомлення надходять по одному. */
export const Chat: React.FC<SceneProps<ChatScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts } = useTheme();
  const total = scene.durationInFrames;
  const life = frame / total;
  const { messages } = scene;
  const slot = (total - START - TAIL) / Math.max(messages.length, 1);
  const lead = Math.min(20, Math.round(slot * 0.45));

  const plan = messages.map((message, index) => {
    const begin = Math.round(START + index * slot);
    const previous = messages[index - 1];
    // Після кнопок бота користувач не друкує, а тисне одну з них.
    const pressed =
      message.from === "user" &&
      previous?.from === "bot" &&
      (previous.buttons?.length ?? 0) > 0;
    return { message, begin, at: begin + (pressed ? 14 : lead), pressed };
  });

  const typed = plan
    .filter(
      (item) =>
        item.message.from === "user" &&
        !item.pressed &&
        frame >= item.begin &&
        frame < item.at,
    )
    .map((item) =>
      item.message.text.slice(
        0,
        Math.ceil(
          ramp(
            frame,
            item.begin + 1,
            item.at - 3,
            0,
            item.message.text.length,
            LINEAR,
          ),
        ),
      ),
    )[0];
  const sent = plan
    .filter((item) => item.message.from === "user")
    .reduce(
      (peak, item) =>
        Math.max(
          peak,
          ramp(frame, item.at - 2, item.at + 3) *
            (1 - ramp(frame, item.at + 3, item.at + 12)),
        ),
      0,
    );

  const enter = ramp(frame, 2, 30);
  const cam: Cam = {
    x: mix(-120, 120, life),
    y: 0,
    z: -200,
    yaw: mix(-0.12, 0.1, life),
    pitch: 0,
    cx: 960,
    cy: 540,
  };
  const center = { x: PHONE.x + PHONE.w / 2, y: PHONE.y + PHONE.h / 2 };

  const bubble = (bot: boolean): React.CSSProperties => ({
    maxWidth: 470,
    padding: "15px 22px 17px",
    borderRadius: bot ? "28px 28px 28px 8px" : "28px 28px 8px 28px",
    background: bot
      ? colors.chip
      : `linear-gradient(160deg, ${colors.accent}, ${colors.accent}d0)`,
    color: bot ? colors.ink : colors.onAccent,
    fontFamily: fonts.text,
    fontWeight: 500,
    fontSize: 30,
    lineHeight: 1.26,
    boxShadow: bot
      ? `inset 0 0 0 1px ${colors.ink}14`
      : `0 12px 34px -10px ${colors.accent}aa`,
    transformOrigin: bot ? "0 100%" : "100% 100%",
  });

  return (
    <Stage>
      <Atmosphere x={73} y={50} />
      <Network cam={cam} time={frame / 24} opacity={0.45} />
      {plan.map((item, index) => (
        <Ring
          key={index}
          cx={center.x}
          cy={center.y}
          progress={ramp(frame, item.at, item.at + 36, 0, 1, LINEAR)}
          radius={700}
          strength={0.55}
        />
      ))}
      <SideHeading
        index={scene.index}
        title={scene.title}
        text={scene.text}
        width={840}
      />
      <div
        style={{
          position: "absolute",
          left: PHONE.x,
          top: PHONE.y,
          width: PHONE.w,
          height: PHONE.h,
          perspective: 2200,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            transformStyle: "preserve-3d",
            opacity: ramp(frame, 2, 14),
            transform: `translate3d(${(1 - enter) * 240}px, ${10 * Math.sin(frame / 40)}px, 0) rotateY(${mix(-40, -15, enter) + 2.5 * Math.sin(frame / 48)}deg) rotateX(${5 + 1.5 * Math.cos(frame / 60)}deg)`,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 56,
              border: `1.5px solid ${colors.accent}66`,
              background: `${colors.accent}0d`,
              transform: "translateZ(-110px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 56,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              background: `linear-gradient(170deg, ${colors.card}, ${colors.page})`,
              boxShadow: `inset 0 0 0 1.5px ${colors.ink}26, inset 0 1px 0 ${colors.ink}4d, 0 70px 130px -40px rgba(0,0,0,0.9), 0 0 150px ${colors.accent}3d`,
            }}
          >
            <div
              style={{
                height: 108,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "0 30px",
                boxShadow: `inset 0 -1px 0 ${colors.line}`,
                background: `${colors.card}`,
              }}
            >
              <span
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: "50%",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: `linear-gradient(150deg, ${colors.accent}, ${colors.accent}99)`,
                  color: colors.onAccent,
                  fontFamily: fonts.head,
                  fontWeight: 700,
                  fontSize: 28,
                }}
              >
                {scene.peer.slice(0, 1).toUpperCase()}
              </span>
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontFamily: fonts.text,
                  fontWeight: 600,
                  fontSize: 33,
                  color: colors.ink,
                }}
              >
                {scene.peer}
              </span>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  flexShrink: 0,
                  background: colors.accent,
                  boxShadow: `0 0 ${10 + 10 * Math.sin(frame / 7)}px ${colors.accent}`,
                }}
              />
            </div>
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                padding: "0 24px 10px",
                maskImage:
                  "linear-gradient(transparent 0, black 70px, black 100%)",
              }}
            >
              {plan.map((item, index) => {
                if (frame < item.begin) return null;
                const bot = item.message.from === "bot";
                const typing = bot
                  ? ramp(frame, item.begin, item.begin + 6) *
                    (1 - ramp(frame, item.at, item.at + 5))
                  : 0;
                const grow = ramp(frame, item.at, item.at + 9);
                const pop = spring({
                  frame: frame - item.at,
                  fps,
                  config: { damping: 13, stiffness: 190, mass: 0.6 },
                });
                const buttons = item.message.buttons ?? [];
                const next = plan[index + 1];
                const pressAt = next?.pressed ? next.begin + 3 : undefined;
                const chosen = next
                  ? Math.max(0, buttons.indexOf(next.message.text))
                  : 0;
                const inRow =
                  buttons.length <= 2 &&
                  buttons.every((label) => label.length <= 14);
                return (
                  <Fragment key={index}>
                    {typing > 0 ? (
                      <Row size={typing} align="flex-start">
                        <div
                          style={{
                            ...bubble(true),
                            display: "flex",
                            gap: 9,
                            padding: "24px 24px",
                          }}
                        >
                          {[0, 1, 2].map((dot) => {
                            const wave = Math.sin(
                              (frame - item.begin) / 2.6 - dot * 1.1,
                            );
                            return (
                              <span
                                key={dot}
                                style={{
                                  width: 13,
                                  height: 13,
                                  borderRadius: "50%",
                                  background: colors.muted,
                                  opacity: 0.55 + 0.45 * wave,
                                  translate: `0px ${-5 * Math.max(wave, 0)}px`,
                                }}
                              />
                            );
                          })}
                        </div>
                      </Row>
                    ) : null}
                    {grow > 0 ? (
                      <Row size={grow} align={bot ? "flex-start" : "flex-end"}>
                        <div
                          style={{
                            ...bubble(bot),
                            opacity: ramp(frame, item.at, item.at + 5),
                            scale: 0.7 + 0.3 * pop,
                          }}
                        >
                          {item.message.text}
                        </div>
                      </Row>
                    ) : null}
                    {buttons.length > 0 && frame >= item.at + 10 ? (
                      <Row
                        size={ramp(frame, item.at + 10, item.at + 19)}
                        align="stretch"
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: inRow ? "row" : "column",
                            gap: 10,
                          }}
                        >
                          {buttons.map((label, at) => {
                            const hit =
                              pressAt !== undefined && at === chosen
                                ? ramp(frame, pressAt, pressAt + 16, 0, 1)
                                : 0;
                            const dip =
                              pressAt !== undefined && at === chosen
                                ? Math.sin(
                                    Math.PI *
                                      ramp(
                                        frame,
                                        pressAt,
                                        pressAt + 9,
                                        0,
                                        1,
                                        LINEAR,
                                      ),
                                  )
                                : 0;
                            return (
                              <div
                                key={label}
                                style={{
                                  position: "relative",
                                  flex: 1,
                                  overflow: "hidden",
                                  padding: "15px 12px 17px",
                                  borderRadius: 18,
                                  textAlign: "center",
                                  whiteSpace: "nowrap",
                                  fontFamily: fonts.text,
                                  fontWeight: 600,
                                  fontSize: 30,
                                  lineHeight: 1.1,
                                  color:
                                    hit > 0.3 ? colors.onAccent : colors.ink,
                                  background: `${colors.accent}24`,
                                  boxShadow: `inset 0 0 0 1.5px ${colors.accent}77`,
                                  opacity: ramp(
                                    frame,
                                    item.at + 12 + at * 4,
                                    item.at + 22 + at * 4,
                                  ),
                                  scale: 1 - 0.07 * dip,
                                }}
                              >
                                {hit > 0 ? (
                                  <span
                                    style={{
                                      position: "absolute",
                                      left: "50%",
                                      top: "50%",
                                      width: 620 * hit,
                                      height: 620 * hit,
                                      translate: "-50% -50%",
                                      borderRadius: "50%",
                                      background: colors.accent,
                                    }}
                                  />
                                ) : null}
                                <span style={{ position: "relative" }}>
                                  {label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </Row>
                    ) : null}
                  </Fragment>
                );
              })}
            </div>
            <div
              style={{
                height: 100,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "0 22px",
                boxShadow: `inset 0 1px 0 ${colors.line}`,
                background: colors.card,
              }}
            >
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: 68,
                  borderRadius: 34,
                  padding: "0 26px",
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  background: colors.page,
                  boxShadow: `inset 0 0 0 1px ${colors.line}`,
                  fontFamily: fonts.text,
                  fontWeight: 500,
                  fontSize: 30,
                  color: colors.ink,
                }}
              >
                {typed}
                <span
                  style={{
                    width: 3,
                    height: 34,
                    borderRadius: 2,
                    background: colors.accent,
                    opacity: typed ? 1 : 0.35 + 0.35 * Math.sin(frame / 5),
                  }}
                />
              </div>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: "50%",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: colors.accent,
                  boxShadow: `0 0 ${30 * sent}px ${colors.accent}`,
                  scale: 1 - 0.12 * sent,
                }}
              >
                <svg width={30} height={30} viewBox="0 0 24 24">
                  <path
                    d="M4 12 20 4l-4.5 16-3.5-6.5L4 12Z"
                    fill={colors.onAccent}
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
      {plan.map((item, index) => (
        <Fragment key={index}>
          <Sfx name="switch" at={item.at} volume={0.16} />
          {item.pressed ? (
            <Sfx name="mouse-click" at={item.begin + 3} volume={0.45} />
          ) : null}
        </Fragment>
      ))}
    </Stage>
  );
};
