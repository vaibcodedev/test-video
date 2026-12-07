import { loadFont } from "@remotion/fonts";
import { createContext, useContext } from "react";
import { staticFile } from "remotion";

import type { Theme, VideoProject } from "./types";

const ProjectContext = createContext<VideoProject | null>(null);

export const ProjectProvider = ProjectContext.Provider;

export function useProject(): VideoProject {
  const project = useContext(ProjectContext);
  if (!project) throw new Error("Компонент рушія стоїть поза <Showcase>.");
  return project;
}

export function useTheme(): Theme {
  return useProject().theme;
}

const loaded = new Set<string>();

/** Викликається один раз на проєкт; loadFont() сам затримує рендер до завантаження шрифту. */
export function loadProjectFonts(
  project: Pick<VideoProject, "id" | "fonts">,
): void {
  for (const face of project.fonts) {
    const url = staticFile(`${project.id}/fonts/${face.file}`);
    if (loaded.has(url)) continue;
    loaded.add(url);
    void loadFont({
      family: face.family,
      url,
      weight: face.weight,
      unicodeRange: face.unicodeRange,
    });
  }
}
