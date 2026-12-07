import type { Shot } from "../engine/types";

// Формат src/projects/<id>/case.json. Назви знімків і елементів — із shots.json проєкту,
// image — шлях від public/. Тексти показуються як є (великі літери пишуться в самому файлі).

type Base = { seconds?: number };

export type Tile = [shot: string, offsetY: number];

export type CaseScene = Base &
  (
    | /** Слова прокручуються одне за одним. */
    { type: "words"; words: string[] }
    /** Щільний блок із кількох слів, колажна рамка й печатка. */
    | {
        type: "poster";
        lines: string[];
        seal?: { text: string; center: string };
      }
    /** Варіанти товару: курсор вибирає, товар повертається. */
    | {
        type: "variants";
        title: string;
        items: {
          color: string;
          name?: string;
          background?: string;
          /** PNG без тла. Без нього — лише кружок. */
          image?: string;
        }[];
      }
    /** Клік по кнопці розгортає її в панель (кошик, форму, бронювання). */
    | {
        type: "action";
        title: string;
        subtitle?: string;
        button: string;
        panel: {
          title: string;
          badge?: string;
          item?: {
            name: string;
            details?: string;
            price?: string;
            image?: string;
          };
          total?: { label: string; value: number; suffix?: string };
          primary?: string;
          /** «shop Pay» малюється як логотип. */
          secondary?: string;
        };
      }
    /** Сторінка сайту; click + after показують клік і результат. */
    | {
        type: "screen";
        title: string;
        shot: string;
        focus?: string;
        click?: string;
        after?: string;
      }
    /** Один–три телефони. */
    | { type: "phones"; title: string; shots: string[] }
    /** Нахилена стіна сторінок. */
    | { type: "wall"; title: string; tiles?: Tile[] }
    /** Назва та стек. */
    | { type: "end"; title: string; line?: string }
  );

export type CaseData = {
  /** Колір проєкту (#rrggbb). */
  color: string;
  scenes: CaseScene[];
};

export type CaseProps = {
  id: string;
  data: CaseData;
  shots: Record<string, Shot>;
  /** Тло самого сайту — під знімками. */
  siteColor: string;
  /** Тривалість кожної сцени в кадрах (рахує scripts/case.mjs). */
  frames: number[];
};
