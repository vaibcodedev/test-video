import type { Template } from "../../types";
import { Cover } from "./Cover";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import { Phones } from "./Phones";
import { Stats } from "./Stats";
import { Tour } from "./Tour";

export const glass: Template = {
  id: "glass",
  name: "Скляна вежа",
  description:
    "Сторінки здіймаються вежею скляних пластин над темною сценою зі світлом знизу — шапка, тіло, виділений елемент, панелі — і знову складаються у фронтальний екран.",
  Cover,
  coverFrame: 54,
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
