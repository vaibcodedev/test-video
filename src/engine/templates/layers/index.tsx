import type { Template } from "../../types";
import { Cover } from "./Cover";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import { Phones } from "./Phones";
import { Stats } from "./Stats";
import { Tour } from "./Tour";

export const layers: Template = {
  id: "layers",
  name: "Розбір на шари",
  description:
    "Сторінки лежать в ізометрії на креслярській сітці, розкладаються на шари — шапка, тіло, виділений елемент, панелі — і знову стають фронтально.",
  Cover,
  coverFrame: 30,
  transitionFrames: 15,
  scenes: {
    intro: Intro,
    tour: Tour,
    phones: Phones,
    stats: Stats,
    outro: Outro,
  },
  // Стопка старої сцени злітає в першій половині напливу, нова опускається в другій: наплив міняє лише підлогу.
  enter: () => "fade",
};
