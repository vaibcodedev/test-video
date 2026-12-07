import type { Template } from "../../types";
import { Cover } from "./Cover";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import { Phones } from "./Phones";
import { Stats } from "./Stats";
import { Tour } from "./Tour";

export const tunnel: Template = {
  id: "tunnel",
  name: "Тунель",
  description:
    "Сторінки висять одна за одною в темному коридорі зі світлових рамок: камера стоїть перед сторінкою, а на зміні екрана пролітає крізь неї до наступної.",
  Cover,
  coverFrame: 40,
  transitionFrames: 15,
  scenes: {
    intro: Intro,
    tour: Tour,
    phones: Phones,
    stats: Stats,
    outro: Outro,
  },
  // Кожна сцена закінчується ривком уперед і починається підльотом: наплив зшиває їх в один політ.
  enter: () => "fade",
};
