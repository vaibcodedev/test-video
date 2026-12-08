// Ролик кейсу у стилі «Типографіка»: усе, що залежить від роботи, приходить пропсами
// з case.json і shots.json. Без звуку. Запускається через npm run case (scripts/case.mjs).
import type React from "react";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { ActionScene } from "./action";
import type { BrutalProps } from "./brutal/types";
import { BrutalCover, BrutalVideo, coverFrames } from "./brutal/video";
import {
  CaseProvider,
  Fonts,
  FPS,
  IN_OUT,
  INK,
  PUSH,
  tween,
  useCase,
} from "./kit";
import {
  EndScene,
  PhonesScene,
  PosterScene,
  ScreenScene,
  Tiles,
  VariantsScene,
  WallScene,
  WordsScene,
} from "./scenes";
import type { CaseProps, CaseScene } from "./types";

const Scene: React.FC<{ scene: CaseScene; onColor: boolean }> = ({
  scene,
  onColor,
}) => {
  switch (scene.type) {
    case "words":
      return <WordsScene scene={scene} />;
    case "poster":
      return <PosterScene scene={scene} />;
    case "variants":
      return <VariantsScene scene={scene} />;
    case "action":
      return <ActionScene scene={scene} />;
    case "screen":
      return <ScreenScene scene={scene} onColor={onColor} />;
    case "phones":
      return <PhonesScene scene={scene} onColor={onColor} />;
    case "wall":
      return <WallScene scene={scene} />;
    case "end":
      return <EndScene scene={scene} />;
  }
};

/** Наступна сцена наїжджає знизу, попередня трохи відходить угору. */
const Push: React.FC<{
  enter: boolean;
  exitAt: number | null;
  children: React.ReactNode;
}> = ({ enter, exitAt, children }) => {
  const frame = useCurrentFrame();
  const incoming = enter ? tween(frame, 0, PUSH, 1080, 0, IN_OUT) : 0;
  const outgoing =
    exitAt === null ? 0 : tween(frame, exitAt, PUSH, 0, -324, IN_OUT);
  return (
    <AbsoluteFill
      style={{ translate: `0 ${incoming + outgoing}px`, overflow: "hidden" }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Фінал відкривається темними стрічками: непарні згори, парні знизу. */
const Strips: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const width = 1920 / 6;
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: i * width,
            top: 0,
            // Піксель внахлест, щоб між стрічками не лишалося щілини.
            width: width + 1,
            height: 1080,
            background: INK,
            translate: `0 ${(i % 2 ? 1 : -1) * tween(frame, i * 3, PUSH - 12, 100, 0, IN_OUT)}%`,
          }}
        />
      ))}
      {/* Вміст малюється один раз: копії по стрічках лишали шви на літерах. */}
      {children}
    </>
  );
};

const Video: React.FC<CaseProps> = (props) => {
  const { scenes } = props.data;
  let start = 0;
  return (
    <CaseProvider value={props}>
      <Fonts id={props.id}>
        <AbsoluteFill style={{ background: INK }}>
          {scenes.map((scene, i) => {
            // Сцена з'являється раніше за свою частку: перехід закінчується точно на удар.
            const lead = i ? PUSH : 0;
            const from = start - lead;
            const length = props.frames[i] + lead;
            start += props.frames[i];
            const covered = scenes[i + 1]?.type === "end";
            const last = i === scenes.length - 1;
            const body = <Scene scene={scene} onColor={i % 2 === 0} />;
            return (
              <Sequence key={i} from={from} durationInFrames={length}>
                {scene.type === "end" ? (
                  <Strips>{body}</Strips>
                ) : (
                  <Push
                    enter={i > 0}
                    // Перед фіналом сцена лишається на місці: її накривають стрічки.
                    exitAt={covered || last ? null : length - PUSH}
                  >
                    {body}
                  </Push>
                )}
              </Sequence>
            );
          })}
        </AbsoluteFill>
      </Fonts>
    </CaseProvider>
  );
};

/** Картка для сітки портфоліо: стіна сторінок без тексту. */
const Wave: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { data, accent } = useCase();
  // 0 → 1 → 0 за цикл: перший і останній кадри збігаються.
  const wave = (1 - Math.cos((frame / durationInFrames) * Math.PI * 2)) / 2;
  const wall = data.scenes.find((scene) => scene.type === "wall");
  return (
    <AbsoluteFill style={{ background: accent, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: -160,
          top: -40,
          width: 1920,
          height: 1080,
        }}
      >
        <Tiles
          tiles={wall?.type === "wall" ? wall.tiles : undefined}
          shift={wave * 200 - 100}
        />
      </div>
    </AbsoluteFill>
  );
};

const Cover: React.FC<CaseProps> = (props) => (
  <CaseProvider value={props}>
    <Wave />
  </CaseProvider>
);

const EMPTY: CaseProps = {
  id: "ionov-store",
  data: { color: "#F5A623", scenes: [] },
  shots: {},
  siteColor: "#121212",
  frames: [],
};

const EMPTY_BRUTAL: BrutalProps = {
  id: "ionov-store",
  data: { style: "brutal", color: "#F5A623", brand: "", sections: [] },
  shots: {},
  siteColor: "#121212",
  frames: [],
  steps: [],
};

const Root: React.FC = () => (
  <>
    <Composition
      id="brutal"
      component={BrutalVideo}
      fps={FPS}
      width={1920}
      height={1080}
      durationInFrames={1}
      defaultProps={EMPTY_BRUTAL}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(
          1,
          props.frames.reduce((sum, length) => sum + length, 0),
        ),
      })}
    />
    <Composition
      id="brutal-cover"
      component={BrutalCover}
      fps={30}
      width={1600}
      height={1000}
      durationInFrames={180}
      defaultProps={EMPTY_BRUTAL}
      calculateMetadata={({ props }) => ({
        durationInFrames: coverFrames(props.data, props.shots),
      })}
    />
    <Composition
      id="case"
      component={Video}
      fps={FPS}
      width={1920}
      height={1080}
      durationInFrames={1}
      defaultProps={EMPTY}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(
          1,
          props.frames.reduce((sum, length) => sum + length, 0),
        ),
      })}
    />
    <Composition
      id="case-cover"
      component={Cover}
      fps={30}
      width={1600}
      height={1000}
      durationInFrames={180}
      defaultProps={EMPTY}
    />
  </>
);

registerRoot(Root);
