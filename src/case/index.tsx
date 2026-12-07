// Ролик кейсу: усе, що залежить від роботи, приходить пропсами з case.json і shots.json.
// Запускається через npm run case (scripts/case.mjs).
import type React from "react";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  Series,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { ShotView } from "../engine/components/ShotView";
import { loadProjectFonts } from "../engine/project";
import { CaseProvider, Phone, Screen, useCase, useShot } from "./parts";
import {
  ClickScene,
  EndScene,
  PanelScene,
  PhonesScene,
  ScreenScene,
} from "./scenes";
import type { CaseProps, CaseScene } from "./types";

const FPS = 30;
const SECONDS: Record<CaseScene["type"], number> = {
  screen: 3.5,
  click: 4,
  panel: 3,
  phones: 3.5,
  end: 3.5,
};
const frames = (scene: CaseScene) =>
  Math.round((scene.seconds ?? SECONDS[scene.type]) * FPS);

const CYRILLIC = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";
const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";

function loadFonts(id: string): void {
  loadProjectFonts({
    id,
    fonts: ["Unbounded", "Onest"].flatMap((family) =>
      [
        ["latin", LATIN],
        ["cyrillic", CYRILLIC],
      ].map(([subset, unicodeRange]) => ({
        family,
        file: `${family.toLowerCase()}-${subset}-wght-normal.woff2`,
        weight: "100 900",
        unicodeRange,
      })),
    ),
  });
}

const Scene: React.FC<{ scene: CaseScene; accent: boolean }> = ({
  scene,
  accent,
}) => {
  switch (scene.type) {
    case "screen":
      return <ScreenScene scene={scene} accent={accent} />;
    case "click":
      return <ClickScene scene={scene} accent={accent} />;
    case "panel":
      return <PanelScene scene={scene} accent={accent} />;
    case "phones":
      return <PhonesScene scene={scene} accent={accent} />;
    case "end":
      return <EndScene scene={scene} accent={accent} />;
  }
};

const Video: React.FC<CaseProps> = (props) => {
  loadFonts(props.id);
  return (
    <CaseProvider value={props}>
      <Series>
        {props.data.scenes.map((scene, i) => (
          <Series.Sequence key={i} durationInFrames={frames(scene)}>
            {/* Тло чергується: колір проєкту, нейтральне, колір проєкту… */}
            <Scene scene={scene} accent={i % 2 === 0} />
          </Series.Sequence>
        ))}
      </Series>
    </CaseProvider>
  );
};

const CoverScreens: React.FC = () => {
  const { data } = useCase();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  // 0 → 1 → 0 за цикл: перший і останній кадри збігаються.
  const wave = (1 - Math.cos((frame / durationInFrames) * Math.PI * 2)) / 2;
  const { desktop, mobile } = data.cover;
  return (
    <AbsoluteFill style={{ background: data.color }}>
      {desktop ? (
        <>
          <CoverDesktop name={desktop} scroll={wave * 420} />
          {mobile ? (
            <Phone
              name={mobile}
              width={370}
              scroll={wave * 220}
              style={{ left: 1130, top: 300 }}
            />
          ) : null}
        </>
      ) : mobile ? (
        <Phone
          name={mobile}
          width={560}
          scroll={wave * 300}
          style={{ left: 520, top: 90 }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

const CoverDesktop: React.FC<{ name: string; scroll: number }> = ({
  name,
  scroll,
}) => (
  <Screen width={1500} height={960} style={{ left: 110, top: 110 }}>
    <ShotView
      shot={useShot(name)}
      width={1500}
      height={960}
      scroll={scroll}
      pinBottom={null}
    />
  </Screen>
);

/** Картка для сітки портфоліо: без тексту — назву й стек показує сам сайт. */
const Cover: React.FC<CaseProps> = (props) => (
  <CaseProvider value={props}>
    <CoverScreens />
  </CaseProvider>
);

const EMPTY: CaseProps = {
  id: "ionov-store",
  data: { color: "#F5A623", scenes: [], cover: {} },
  shots: {},
  siteColor: "#121212",
};

const Root: React.FC = () => (
  <>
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
          props.data.scenes.reduce((sum, scene) => sum + frames(scene), 0),
        ),
      })}
    />
    <Composition
      id="case-cover"
      component={Cover}
      fps={FPS}
      width={1600}
      height={1000}
      durationInFrames={FPS * 6}
      defaultProps={EMPTY}
    />
  </>
);

registerRoot(Root);
