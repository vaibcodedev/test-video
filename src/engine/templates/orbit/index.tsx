import type { Template } from "../../types";
import { Cover } from "./Cover";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import { Phones } from "./Phones";
import { Stats } from "./Stats";
import { Tour } from "./Tour";

export const orbit: Template = {
  id: "orbit",
  name: "Орбіта шарів",
  description:
    "Сторінки висять у темному просторі серед орбітальних кілець: камера повільно облітає стос, шари каскадом розходяться вглиб, лишаючи контурний слід, і знову сходяться у фронтальний вигляд.",
  Cover,
  coverFrame: 20,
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
