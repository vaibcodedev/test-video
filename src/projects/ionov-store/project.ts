import { loadProjectFonts } from "../../engine/project";
import type { Shot, VideoProject } from "../../engine/types";
import { Logo } from "./Logo";
import shots from "./shots.json";
import { STORY } from "./story";
import { FONTS, THEME } from "./theme";

export const ionovStore: VideoProject = {
  id: "ionov-store",
  fps: 30,
  width: 1920,
  height: 1080,
  theme: THEME,
  fonts: FONTS,
  sound: true,
  // shots.json пише scripts/capture.mjs.
  shots: shots as Record<string, Shot>,
  Logo,
  story: STORY,
  card: {
    title: "Ionov Store",
    subtitle: "Headless-магазин техніки Apple на Shopify Hydrogen",
    tags: ["Shopify Hydrogen", "React Router 7", "Tailwind CSS 4"],
  },
};

loadProjectFonts(ionovStore);
