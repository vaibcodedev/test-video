import { Audio } from "@remotion/media";
import type React from "react";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { ShotView } from "../engine/components/ShotView";
import { EASE_IN_OUT, ramp } from "../engine/motion";
import {
  Cursor,
  Headline,
  inkOn,
  Phone,
  Screen,
  useCase,
  useShot,
  useStage,
} from "./parts";
import type { CaseScene } from "./types";

type Of<T extends CaseScene["type"]> = Extract<CaseScene, { type: T }>;

const WINDOW = { width: 1700, height: 900 };

/** Прокрутка у px відео в тих самих межах, що й у ShotView. */
function clampScroll(
  shot: { width: number; height: number },
  scroll: number,
): number {
  const image = (shot.height * WINDOW.width) / shot.width;
  return Math.min(Math.max(scroll, 0), Math.max(image - WINDOW.height, 0));
}

function useHotspot(shotName: string, name: string) {
  const rect = useShot(shotName).hotspots[name];
  if (!rect)
    throw new Error(`У знімку «${shotName}» немає елемента «${name}».`);
  return rect;
}

const Sound: React.FC<{ name: "whoosh" | "mouse-click"; at?: number }> = ({
  name,
  at = 0,
}) => {
  if (useCase().data.sound === false) return null;
  return (
    <Sequence from={at} layout="none">
      <Audio src={staticFile(`sfx/${name}.wav`)} volume={0.4} />
    </Sequence>
  );
};

/** Заголовок угорі, під ним вікно, що виходить за нижній край кадру. */
const Page: React.FC<{
  title: string;
  label?: string;
  accent: boolean;
  zoomFrom?: number;
  children: React.ReactNode;
}> = ({ title, label, accent, zoomFrom = 0, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const background = useStage(accent);
  const color = inkOn(background);
  return (
    <AbsoluteFill style={{ background, padding: "72px 110px 0" }}>
      <Sound name="whoosh" />
      {label ? (
        <div
          style={{
            fontFamily: "Onest",
            fontWeight: 600,
            fontSize: 38,
            color,
            opacity: 0.65,
            marginBottom: 16,
          }}
        >
          {label}
        </div>
      ) : null}
      <Headline color={color} width={1700}>
        {title}
      </Headline>
      <div style={{ position: "relative", marginTop: 52 }}>
        <Screen
          {...WINDOW}
          style={{
            left: 0,
            top: 0,
            translate: `0 ${ramp(frame, 0, 28, 180, 0)}px`,
            scale: String(
              ramp(frame, zoomFrom, durationInFrames, 1, 1.05, EASE_IN_OUT),
            ),
            transformOrigin: "55% 15%",
          }}
        >
          {children}
        </Screen>
      </div>
    </AbsoluteFill>
  );
};

export const ScreenScene: React.FC<{
  scene: Of<"screen">;
  accent: boolean;
}> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const shot = useShot(scene.shot);
  const focus = scene.focus ? shot.hotspots[scene.focus] : undefined;
  if (scene.focus && !focus)
    throw new Error(
      `У знімку «${scene.shot}» немає елемента «${scene.focus}».`,
    );
  const target = focus ? focus.y * (WINDOW.width / shot.width) - 60 : 90;
  return (
    <Page title={scene.title} label={scene.label} accent={accent}>
      <ShotView
        shot={shot}
        {...WINDOW}
        scroll={ramp(
          frame,
          focus ? 15 : 35,
          durationInFrames,
          0,
          clampScroll(shot, target),
          EASE_IN_OUT,
        )}
        pinTop={null}
        pinBottom={null}
      />
    </Page>
  );
};

export const ClickScene: React.FC<{
  scene: Of<"click">;
  accent: boolean;
}> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const before = useShot(scene.shot);
  const after = useShot(scene.after ?? scene.shot);
  const rect = useHotspot(scene.shot, scene.click);
  const at = 48;
  const scale = WINDOW.width / before.width;
  const centerY = (rect.y + rect.h / 2) * scale;
  const scroll = clampScroll(
    before,
    scene.scroll === undefined ? centerY - 480 : scene.scroll * scale,
  );
  const x = (rect.x + rect.w / 2) * scale;
  const y = centerY - scroll;
  return (
    <Page title={scene.title} accent={accent} zoomFrom={at}>
      <Sound name="mouse-click" at={at} />
      <ShotView
        shot={frame < at ? before : after}
        {...WINDOW}
        scroll={scroll}
        pinTop={null}
        pinBottom={null}
      />
      <Cursor
        x={ramp(
          frame,
          12,
          40,
          x > 1200 ? x - 420 : x + 420,
          x - 8,
          EASE_IN_OUT,
        )}
        y={ramp(frame, 12, 40, y + 300, y - 4, EASE_IN_OUT)}
        press={frame >= at - 3 && frame < at + 4}
      />
    </Page>
  );
};

export const PanelScene: React.FC<{
  scene: Of<"panel">;
  accent: boolean;
}> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const shot = useShot(scene.shot);
  const rect = useHotspot(scene.shot, scene.element);
  const background = useStage(accent);
  const scale = Math.min(820 / rect.w, 1180 / rect.h);
  const width = rect.w * scale;
  const height = rect.h * scale;
  return (
    <AbsoluteFill style={{ background }}>
      <Sound name="whoosh" />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 110 }}>
        <Headline color={inkOn(background)} width={800}>
          {scene.title}
        </Headline>
      </AbsoluteFill>
      <Screen
        width={width}
        height={height}
        radius={36}
        style={{
          left: 1400 - width / 2,
          top: Math.max(70, (1080 - height) / 2),
          translate: `${ramp(frame, 0, 24, 900, 0)}px ${
            height > 940
              ? ramp(frame, 24, durationInFrames, 0, -60, EASE_IN_OUT)
              : 0
          }px`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -rect.x * scale,
            top: -rect.y * scale,
            width: shot.width * scale,
            height: shot.height * scale,
          }}
        >
          <ShotView
            shot={shot}
            width={shot.width * scale}
            height={shot.height * scale}
            pinTop={null}
            pinBottom={null}
          />
        </div>
      </Screen>
    </AbsoluteFill>
  );
};

export const PhonesScene: React.FC<{
  scene: Of<"phones">;
  accent: boolean;
}> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const background = useStage(accent);
  const shots = scene.shots.slice(0, 3);
  const left = (1920 - (shots.length * 480 + (shots.length - 1) * 60)) / 2;
  return (
    <AbsoluteFill style={{ background }}>
      <Sound name="whoosh" />
      <Headline
        color={inkOn(background)}
        width={1700}
        style={{ margin: "76px auto 0", textAlign: "center" }}
      >
        {scene.title}
      </Headline>
      {shots.map((name, i) => (
        <Phone
          key={`${name}-${i}`}
          name={name}
          width={480}
          style={{
            left: left + i * 540,
            top: shots.length === 3 && i === 1 ? 270 : 340,
            translate: `0 ${
              ramp(frame, i * 5, 34 + i * 5, 820, 0) -
              ramp(frame, 30, durationInFrames, 0, 40, EASE_IN_OUT)
            }px`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

export const EndScene: React.FC<{ scene: Of<"end">; accent: boolean }> = ({
  scene,
  accent,
}) => {
  const frame = useCurrentFrame();
  const background = useStage(accent);
  const color = inkOn(background);
  const appear = (delay: number): React.CSSProperties => ({
    opacity: ramp(frame, delay, delay + 18),
    translate: `0 ${ramp(frame, delay, delay + 18, 32, 0)}px`,
  });
  return (
    <AbsoluteFill
      style={{
        background,
        color,
        alignItems: "center",
        justifyContent: "center",
        gap: 70,
        fontFamily: "Onest",
        textAlign: "center",
      }}
    >
      <Sound name="whoosh" />
      <Headline color={color} width={1600}>
        {scene.title}
      </Headline>
      {scene.stats?.length ? (
        <div style={{ display: "flex", gap: 120, ...appear(8) }}>
          {scene.stats.map((stat) => (
            <div key={stat.label}>
              <div
                style={{
                  fontFamily: "Unbounded",
                  fontWeight: 700,
                  fontSize: 96,
                }}
              >
                {stat.value}
              </div>
              <div style={{ fontSize: 36, opacity: 0.7 }}>{stat.label}</div>
            </div>
          ))}
        </div>
      ) : null}
      {scene.chips?.length ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 20,
            maxWidth: 1500,
            ...appear(16),
          }}
        >
          {scene.chips.map((chip) => (
            <div
              key={chip}
              style={{
                border: `2px solid ${color}`,
                borderRadius: 99,
                padding: "14px 34px",
                fontSize: 36,
                fontWeight: 600,
              }}
            >
              {chip}
            </div>
          ))}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
