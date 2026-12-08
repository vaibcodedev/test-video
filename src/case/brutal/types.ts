import type { Shot } from "../../engine/types";

// Формат case.json зі "style": "brutal". shot — ім'я знімка з shots.json; елемент — ім'я з його
// hotspots; точки й прямокутники — CSS px сайту; image — шлях від public/.

export type SpriteName = "hand" | "heart" | "bolt" | "star" | "check" | "cart";

export type StickerSpec = {
  text?: string;
  sprite?: SpriteName;
  accent?: boolean;
  /** Кут кадру. */
  at?: "tl" | "tr" | "bl" | "br";
  /** Точне місце замість кута. */
  x?: number;
  y?: number;
  /** Через скільки кадрів від початку розділу з'явитися. */
  delay?: number;
};

export type Step = {
  shot: string;
  /** Що в центрі: елемент або точка [x, y]. Без нього — верх сторінки. */
  focus?: string | [number, number];
  zoom?: number;
  /** Рука клікає по елементу наприкінці кроку. */
  click?: string;
  /** Нова сторінка в'їжджає справа. */
  slide?: boolean;
  /** Адреса в рядку вікна. */
  url?: string;
  seconds?: number;
  /** Товар виходить зі сторінки великим планом (від точки from). */
  popImage?: { image: string; from: [number, number] };
  /** Ділянки сторінки піднімаються: [x, y, ширина, висота]. */
  lift?: [number, number, number, number][];
  /** Великий таймер; останнє число цокає. */
  countdown?: [string, string][];
  /** Великі наліпки одна під одною: характеристики, переваги. */
  notes?: string[];
  stickers?: StickerSpec[];
  /** Панель з іншого знімка виїжджає справа; fly — товар летить у неї. */
  drawer?: {
    shot: string;
    element: string;
    fly?: {
      image: string;
      /** Елемент поточного знімка, звідки летить. */
      from: string;
      to: [number, number];
      /** Рядок панелі, прихований до прильоту. */
      hide?: [number, number, number, number];
    };
  };
};

type Titled = { title: string; stickers?: StickerSpec[]; seconds?: number };

export type Section =
  | { type: "intro"; words: string[]; sticker?: string; seconds?: number }
  | (Titled & { type: "page"; url?: string; steps: Step[] })
  | (Titled & {
      type: "search";
      query: string;
      /** Знімок із підказками: з нього вирізаються мініатюри. */
      shot?: string;
      results: {
        name: string;
        price?: string;
        thumb?: [number, number, number];
      }[];
      select?: number;
    })
  | (Titled & {
      type: "columns";
      items: { shot: string; url?: string; x?: number; y?: number }[];
    })
  | (Titled & {
      type: "phones";
      items: {
        shot: string;
        overlay?: string;
        from?: "left" | "bottom" | "right";
      }[];
    })
  | (Titled & {
      type: "stats";
      items: {
        value: number | string;
        label: string;
        sprite?: SpriteName;
      }[];
    })
  | {
      type: "logo";
      text: string;
      line?: string;
      stickers?: StickerSpec[];
      seconds?: number;
    };

export type BrutalData = {
  style: "brutal";
  color: string;
  /** Ім'я в адресному рядку вікна. */
  brand: string;
  /** Біжучий рядок унизу. */
  ticker?: string[];
  sections: Section[];
  /** Петля й картинка-прев'ю: які екрани гортати (без нього — сторінки з ролика). */
  cover?: {
    desktop?: string;
    screens?: string[];
    phones?: string[];
  };
};

export type BrutalProps = {
  id: string;
  data: BrutalData;
  shots: Record<string, Shot>;
  siteColor: string;
  /** Тривалості в кадрах (рахує scripts/case.mjs): розділів і кроків кожного. */
  frames: number[];
  steps: number[][];
};
