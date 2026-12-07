import type { Template } from "../../types";
import { Cover } from "./Cover";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import { Phones } from "./Phones";
import { Stats } from "./Stats";
import { Tour } from "./Tour";

export const deck: Template = {
  id: "deck",
  name: "Колода",
  description:
    "Сторінки сайту — це картки на темному сукні: їх здають із колоди, вони лягають рівно й велико, перевертаються після кліку, а панелі й виноски лягають зверху окремими картками.",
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
  // Стара картка відлітає у відбій, нову здають із колоди: наплив лише міняє стіл під ними.
  enter: () => "fade",
};
