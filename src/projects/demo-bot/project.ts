import { loadProjectFonts } from "../../engine/project";
import type { VideoProject } from "../../engine/types";
import { Logo } from "./Logo";
import { STORY } from "./story";
import { FONTS, THEME } from "./theme";

export const demoBot: VideoProject = {
  id: "demo-bot",
  fps: 30,
  width: 1920,
  height: 1080,
  theme: THEME,
  fonts: FONTS,
  sound: true,
  shots: {},
  Logo,
  story: STORY,
  card: {
    title: "Демо-бот замовлень",
    subtitle: "Telegram-бот: статус замовлення й запис на самовивіз",
    tags: ["Telegram Bot API", "Node.js", "CRM API"],
  },
};

loadProjectFonts(demoBot);
