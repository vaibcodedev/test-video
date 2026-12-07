import { ProjectProvider } from "./project";
import type { Template, VideoProject } from "./types";

type CoverCompositionProps = {
  readonly project: VideoProject;
  readonly template: Template;
};

export const CoverComposition: React.FC<CoverCompositionProps> = ({
  project,
  template,
}) => (
  <ProjectProvider value={project}>
    <template.Cover />
  </ProjectProvider>
);
