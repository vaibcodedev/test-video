import type { Shot } from "../engine/types";

// Формат src/projects/<id>/case.json. Назви знімків і елементів — із shots.json проєкту.
// «\n» у title переносить рядок; seconds змінює тривалість сцени.

type Base = { title: string; seconds?: number };

export type CaseScene =
  /** Сторінка на всю ширину; label — дрібний рядок над заголовком, focus — куди прокрутити. */
  | (Base & { type: "screen"; shot: string; label?: string; focus?: string })
  /** Курсор клікає по елементу; after — знімок, який з'являється після кліку. */
  | (Base & {
      type: "click";
      shot: string;
      click: string;
      after?: string;
      /** Прокрутка в px сторінки, якщо автоматична не підходить. */
      scroll?: number;
    })
  /** Окремий елемент великим планом: шторка кошика, меню, підказки пошуку. */
  | (Base & { type: "panel"; shot: string; element: string })
  /** Один–три телефони. */
  | (Base & { type: "phones"; shots: string[] })
  /** Фінал: назва, цифри та стек. */
  | (Base & {
      type: "end";
      chips?: string[];
      stats?: { value: string; label: string }[];
    });

export type CaseData = {
  /** Колір проєкту (#rrggbb): тло акцентних сцен і картки. */
  color: string;
  /** Нейтральне тло; без нього — світле для темних сайтів і темне для світлих. */
  background?: string;
  sound?: boolean;
  scenes: CaseScene[];
  /** Знімки для картки та петлі в сітці портфоліо. */
  cover: { desktop?: string; mobile?: string };
};

export type CaseProps = {
  id: string;
  data: CaseData;
  shots: Record<string, Shot>;
  /** Тло самого сайту — під знімками. */
  siteColor: string;
};
