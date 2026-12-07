import { Composition } from "remotion";

import { CoverComposition } from "./engine/CoverComposition";
import { Showcase, showcaseDuration } from "./engine/Showcase";
import { TEMPLATES } from "./engine/templates";
import { COVER_FRAMES, COVER_SIZE } from "./engine/types";
import { PROJECTS } from "./projects";

// Проєкт і шаблон несуть у собі компоненти, а пропси композиції мають бути JSON: тому в кожної
// пари «проєкт × шаблон» свої компоненти-обгортки без пропсів.
const COMPOSITIONS = PROJECTS.flatMap((project) =>
  TEMPLATES.map((template) => ({
    id: `${project.id}-${template.id}`,
    project,
    template,
    Video: () => <Showcase project={project} template={template} />,
    Cover: () => <CoverComposition project={project} template={template} />,
  })),
);

export const RemotionRoot: React.FC = () => (
  <>
    {COMPOSITIONS.map(({ id, project, template, Video, Cover }) => (
      <Composition
        key={id}
        id={id}
        component={Video}
        durationInFrames={Math.max(showcaseDuration(project, template), 1)}
        fps={project.fps}
        width={project.width}
        height={project.height}
      />
    ))}
    {COMPOSITIONS.map(({ id, project, Cover }) => (
      <Composition
        key={`${id}-cover`}
        id={`${id}-cover`}
        component={Cover}
        durationInFrames={COVER_FRAMES}
        fps={project.fps}
        width={COVER_SIZE.width}
        height={COVER_SIZE.height}
      />
    ))}
  </>
);
