import type { Template } from "../../types";
import { Chat } from "./Chat";
import { Cover } from "./Cover";
import { Features } from "./Features";
import { Flow } from "./Flow";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import { Stats } from "./Stats";

export const signal: Template = {
  id: "signal",
  name: "Сигнал",
  description:
    "Для робіт майже без знімків екрана — ботів, інтеграцій, бекенду: листування в об'ємному вікні чату, схема з імпульсом, що біжить вузлами, скляні картки можливостей у глибині.",
  Cover,
  coverFrame: 30,
  transitionFrames: 15,
  scenes: {
    intro: Intro,
    chat: Chat,
    flow: Flow,
    features: Features,
    stats: Stats,
    outro: Outro,
  },
  enter: (scene, _index, previous) => {
    if (scene.kind === "outro" || previous.kind === "intro") return "fade";
    // Схема й картки їдуть туди ж, куди рухається камера в цих сценах.
    if (scene.kind === "flow" || scene.kind === "features") return "slide-left";
    return "fade";
  },
};
