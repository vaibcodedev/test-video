import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Chip } from "../../components/Chip";
import { useProject } from "../../project";
import { COVER_FRAMES, COVER_SIZE } from "../../types";
import { Network } from "./parts";
import { type Cam, fract, TAU } from "./space";

const HUB = { x: 1150, y: 500 };
const RINGS = 4;
const ORBITS = [
  { rx: 210, ry: 78, tilt: -18, turns: 1, phase: 0 },
  { rx: 300, ry: 120, tilt: 24, turns: -1, phase: 2.1 },
  { rx: 390, ry: 150, tilt: -6, turns: 1, phase: 4.2 },
];

/** Картка-прев'ю: назва роботи, бульбашки з її листування й кільця сигналу; рух замкнений у петлю. */
export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { theme, card, story, Logo } = useProject();
  const { colors, fonts } = theme;
  const time = (TAU * frame) / COVER_FRAMES;
  const chat = story.scenes.filter((scene) => scene.kind === "chat")[0];
  const messages = chat?.kind === "chat" ? chat.messages.slice(0, 4) : [];
  const longest = Math.max(
    1,
    ...card.title.split(/\s+/).map((word) => word.length),
  );
  const titleSize = Math.min(124, 760 / (longest * 0.76));
  const cam: Cam = {
    x: 90 * Math.sin(time),
    y: 30 * Math.cos(time),
    z: -150,
    yaw: 0.07 * Math.sin(time),
    pitch: 0.03 * Math.cos(time),
    cx: HUB.x,
    cy: HUB.y,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 42% 60% at ${(HUB.x / COVER_SIZE.width) * 100}% 50%, ${colors.accent}3d 0%, transparent 70%)`,
        }}
      />
      <Network
        cam={cam}
        time={time}
        width={COVER_SIZE.width}
        height={COVER_SIZE.height}
        opacity={messages.length ? 0.7 : 0.95}
      />
      {Array.from({ length: RINGS }, (_, index) => {
        const phase = fract(frame / COVER_FRAMES + index / RINGS);
        const size = 2 * (110 + 560 * phase);
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: HUB.x - size / 2,
              top: HUB.y - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              border: `2px solid ${colors.accent}`,
              boxShadow: `0 0 40px ${colors.accent}55, inset 0 0 40px ${colors.accent}2e`,
              opacity: 0.6 * Math.sin(Math.PI * phase) ** 1.4,
            }}
          />
        );
      })}
      {messages.length ? (
        <div
          style={{
            position: "absolute",
            left: 900,
            top: 0,
            width: 580,
            height: COVER_SIZE.height,
            perspective: 1800,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 22,
              transformStyle: "preserve-3d",
              transform: `rotateY(${-17 + 3 * Math.sin(time)}deg) rotateX(${6 + 2 * Math.cos(time)}deg)`,
            }}
          >
            {messages.map((message, index) => {
              const bot = message.from === "bot";
              return (
                <div
                  key={index}
                  style={{
                    alignSelf: bot ? "flex-start" : "flex-end",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    maxWidth: 470,
                    transform: `translate3d(0, ${9 * Math.sin(time + index * 1.5)}px, ${(index % 2 ? 90 : 0) + 30 * Math.cos(time + index * 1.1)}px)`,
                  }}
                >
                  <div
                    style={{
                      padding: "18px 26px 20px",
                      borderRadius: bot
                        ? "30px 30px 30px 8px"
                        : "30px 30px 8px 30px",
                      background: bot
                        ? `linear-gradient(160deg, ${colors.chip}, ${colors.card})`
                        : `linear-gradient(160deg, ${colors.accent}, ${colors.accent}d0)`,
                      color: bot ? colors.ink : colors.onAccent,
                      fontFamily: fonts.text,
                      fontWeight: 500,
                      fontSize: 34,
                      lineHeight: 1.25,
                      boxShadow: bot
                        ? `inset 0 0 0 1px ${colors.ink}24, 0 30px 60px -20px rgba(0,0,0,0.8)`
                        : `0 24px 60px -16px ${colors.accent}bb`,
                    }}
                  >
                    {message.text}
                  </div>
                  {message.buttons?.length ? (
                    <div style={{ display: "flex", gap: 10 }}>
                      {message.buttons.slice(0, 2).map((label, at) => (
                        <span
                          key={label}
                          style={{
                            flex: 1,
                            padding: "13px 16px 15px",
                            borderRadius: 18,
                            textAlign: "center",
                            whiteSpace: "nowrap",
                            fontFamily: fonts.text,
                            fontWeight: 600,
                            fontSize: 30,
                            lineHeight: 1.1,
                            color: at === 0 ? colors.onAccent : colors.ink,
                            background:
                              at === 0 ? colors.accent : `${colors.accent}2e`,
                            boxShadow: `inset 0 0 0 1.5px ${colors.accent}88`,
                          }}
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {ORBITS.map((orbit, index) => {
            const angle = orbit.turns * time + orbit.phase;
            return (
              <div
                key={index}
                style={{
                  position: "absolute",
                  left: HUB.x - orbit.rx,
                  top: HUB.y - orbit.ry,
                  width: orbit.rx * 2,
                  height: orbit.ry * 2,
                  borderRadius: "50%",
                  border: `1.5px solid ${colors.accent}66`,
                  rotate: `${orbit.tilt}deg`,
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    left: orbit.rx + orbit.rx * Math.cos(angle) - 11,
                    top: orbit.ry + orbit.ry * Math.sin(angle) - 11,
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: colors.ink,
                    boxShadow: `0 0 26px 6px ${colors.accent}`,
                  }}
                />
              </div>
            );
          })}
          <div
            style={{
              position: "absolute",
              left: HUB.x - 70,
              top: HUB.y - 70,
              width: 140,
              height: 140,
              borderRadius: "50%",
              background: `radial-gradient(circle at 35% 30%, ${colors.ink}, ${colors.accent} 60%)`,
              boxShadow: `0 0 ${100 + 40 * Math.sin(time)}px ${colors.accent}`,
              scale: 1 + 0.06 * Math.sin(time),
            }}
          />
        </>
      )}
      <AbsoluteFill
        style={{
          background: `linear-gradient(90deg, ${colors.page} 0%, ${colors.page}e6 34%, transparent 58%)`,
        }}
      />
      <div style={{ position: "absolute", left: 96, top: 92 }}>
        <Logo fontSize={46} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 96,
          bottom: 96,
          width: 780,
          display: "flex",
          flexDirection: "column",
          gap: 30,
        }}
      >
        <div
          style={{
            fontFamily: fonts.head,
            fontWeight: 600,
            fontSize: titleSize,
            lineHeight: 1.02,
            letterSpacing: "-0.04em",
            color: colors.ink,
          }}
        >
          {card.title}
        </div>
        <div
          style={{
            fontFamily: fonts.text,
            fontWeight: 500,
            fontSize: 38,
            lineHeight: 1.28,
            color: colors.muted,
            maxWidth: 700,
          }}
        >
          {card.subtitle}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {card.tags.map((tag) => (
            <Chip key={tag} from={-100} fontSize={30}>
              {tag}
            </Chip>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
