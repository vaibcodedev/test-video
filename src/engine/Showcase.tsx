import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { Fragment } from "react";
import { AbsoluteFill } from "remotion";

import { LightLeak } from "./components/LightLeak";
import { EASE_IN_OUT } from "./motion";
import { ProjectProvider } from "./project";
import type { Enter, SceneSpec, Template, VideoProject } from "./types";

const LEAK_FRAMES = 30;

// Переходи, під час яких дві сусідні сцени видно одночасно.
const PRESENTATIONS: Partial<Record<Enter, () => ReturnType<typeof fade>>> = {
  fade: () => fade(),
  "slide-left": () =>
    slide({ direction: "from-right" }) as ReturnType<typeof fade>,
  "slide-up": () =>
    slide({ direction: "from-bottom" }) as ReturnType<typeof fade>,
};

/** Довжина сцени: у «tour» це сума бітів, в інших задана явно. */
export function sceneDuration(scene: SceneSpec): number {
  return scene.kind === "tour"
    ? scene.beats.reduce((sum, beat) => sum + beat.durationInFrames, 0)
    : scene.durationInFrames;
}

function enters(project: VideoProject, template: Template): Enter[] {
  const scenes = supportedScenes(project, template);
  return scenes.map((scene, index) => {
    const previous = scenes[index - 1];
    return previous ? template.enter(scene, index, previous) : "cut";
  });
}

/** Довжина відео: перехід накладає дві сцени одна на одну, тому сума сцен коротшає на кожен такий перехід. */
export function showcaseDuration(
  project: VideoProject,
  template: Template,
): number {
  const total = supportedScenes(project, template).reduce(
    (sum, scene) => sum + sceneDuration(scene),
    0,
  );
  const overlaps = enters(project, template).filter(
    (enter, index) => index > 0 && enter in PRESENTATIONS,
  ).length;
  return total - overlaps * template.transitionFrames;
}

function renderScene(template: Template, scene: SceneSpec) {
  // Кожна гілка звужує тип сцени під свій компонент.
  switch (scene.kind) {
    case "intro":
      return <template.scenes.intro scene={scene} />;
    case "stats":
      return <template.scenes.stats scene={scene} />;
    case "outro":
      return <template.scenes.outro scene={scene} />;
    case "tour":
      return template.scenes.tour ? (
        <template.scenes.tour scene={scene} />
      ) : null;
    case "phones":
      return template.scenes.phones ? (
        <template.scenes.phones scene={scene} />
      ) : null;
    case "chat":
      return template.scenes.chat ? (
        <template.scenes.chat scene={scene} />
      ) : null;
    case "flow":
      return template.scenes.flow ? (
        <template.scenes.flow scene={scene} />
      ) : null;
    case "features":
      return template.scenes.features ? (
        <template.scenes.features scene={scene} />
      ) : null;
  }
}

/** Сцени сценарію, які цей шаблон уміє показати. */
export function supportedScenes(
  project: VideoProject,
  template: Template,
): SceneSpec[] {
  return project.story.scenes.filter((scene) =>
    Boolean(template.scenes[scene.kind]),
  );
}

type ShowcaseProps = {
  readonly project: VideoProject;
  readonly template: Template;
};

export const Showcase: React.FC<ShowcaseProps> = ({ project, template }) => {
  const modes = enters(project, template);

  return (
    <ProjectProvider value={project}>
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        <TransitionSeries>
          {supportedScenes(project, template).map((scene, index) => {
            const enter = modes[index] ?? "cut";
            const presentation = PRESENTATIONS[enter];
            const name = `${index + 1}. ${"title" in scene ? scene.title : scene.kind}`;
            return (
              <Fragment key={name}>
                {index > 0 && presentation ? (
                  <TransitionSeries.Transition
                    presentation={presentation()}
                    timing={linearTiming({
                      durationInFrames: template.transitionFrames,
                      easing: enter === "fade" ? undefined : EASE_IN_OUT,
                    })}
                  />
                ) : null}
                {index > 0 && enter === "leak" ? (
                  <TransitionSeries.Overlay durationInFrames={LEAK_FRAMES}>
                    <LightLeak seed={index} hueShift={20} />
                  </TransitionSeries.Overlay>
                ) : null}
                <TransitionSeries.Sequence
                  name={name}
                  durationInFrames={sceneDuration(scene)}
                >
                  {renderScene(template, scene)}
                </TransitionSeries.Sequence>
              </Fragment>
            );
          })}
        </TransitionSeries>
      </AbsoluteFill>
    </ProjectProvider>
  );
};
