import type React from "react";

/** Прямокутник елемента в CSS-пікселях від лівого верхнього кута знімка. */
export type Rect = { x: number; y: number; w: number; h: number };

/** Знімок сторінки з scripts/capture.mjs (src/projects/<id>/shots.json). */
export type Shot = {
  /** Шлях від public/. */
  file: string;
  /** Розмір знімка в CSS-пікселях. */
  width: number;
  height: number;
  dpr: number;
  hotspots: Record<string, Rect>;
};

export type Theme = {
  colors: {
    page: string;
    card: string;
    chip: string;
    line: string;
    ink: string;
    muted: string;
    accent: string;
    /** Колір тексту на акцентному тлі. */
    onAccent: string;
  };
  fonts: { head: string; text: string };
};

export type FontFace = {
  family: string;
  /** Файл у public/<project>/fonts. */
  file: string;
  weight: string;
  unicodeRange?: string;
};

// ───────────── Сценарій: що показати. Як саме це виглядає, вирішує шаблон. ─────────────

/** Скляна виноска біля елемента сторінки. */
export type CalloutSpec = {
  /** Назва hotspot у знімку цього біта. */
  target: string;
  title: string;
  text?: string;
};

/** Панель з іншого знімка, що виїжджає поверх сторінки: шторка кошика, меню, підказки пошуку. */
export type OverlaySpec = {
  shot: string;
  /** Hotspot цієї панелі в знімку `shot`. */
  hotspot: string;
  from: "left" | "right" | "bottom" | "top";
};

/** Один «біт» показу сторінки. Порядок усередині біта: прокрутка → виноска/наближення → клік наприкінці. */
export type Beat = {
  /** Який знімок на екрані. Зміна знімка між бітами — це результат кліку попереднього біта. */
  shot: string;
  durationInFrames: number;
  /** Hotspot, до якого сторінка прокручується (стає у верхній третині вікна). */
  scrollTo?: string;
  /** Hotspot, на який наближається камера. */
  zoom?: string;
  callout?: CalloutSpec;
  /** Hotspot, по якому курсор клікає за кілька кадрів до кінця біта. */
  click?: string;
  overlay?: OverlaySpec;
};

export type StatSpec = {
  label: string;
  /** Число дораховується від нуля; `text` показується як є. */
  value?: number;
  text?: string;
};

export type IntroScene = {
  kind: "intro";
  durationInFrames: number;
  subtitle: string;
  chips: string[];
};
export type TourScene = {
  kind: "tour";
  /** Номер розділу: «01». */
  index: string;
  title: string;
  text: string;
  /** Підпис вкладки браузера. */
  tab: string;
  /** Довжина сцени — сума бітів. */
  beats: Beat[];
};
export type PhonesScene = {
  kind: "phones";
  index: string;
  title: string;
  text: string;
  durationInFrames: number;
  /** Два-три телефони; біти кожного йдуть паралельно з рештою. */
  phones: { beats: Beat[] }[];
};
export type StatsScene = {
  kind: "stats";
  index: string;
  title: string;
  durationInFrames: number;
  stats: StatSpec[];
  chips: string[];
};
export type OutroScene = {
  kind: "outro";
  durationInFrames: number;
  text: string;
};

// Сцени для робіт без знімків екрана: боти, інтеграції, бекенд.

/** Листування: повідомлення з'являються по черзі. */
export type ChatScene = {
  kind: "chat";
  index: string;
  title: string;
  text: string;
  durationInFrames: number;
  /** Назва співрозмовника в шапці чату. */
  peer: string;
  messages: {
    from: "user" | "bot";
    text: string;
    /** Кнопки під повідомленням бота. */
    buttons?: string[];
  }[];
};

/** Схема роботи: вузли з'єднуються по черзі зліва направо. */
export type FlowScene = {
  kind: "flow";
  index: string;
  title: string;
  text: string;
  durationInFrames: number;
  steps: { title: string; text: string }[];
};

/** Перелік можливостей: 3–6 карток. */
export type FeaturesScene = {
  kind: "features";
  index: string;
  title: string;
  durationInFrames: number;
  items: { title: string; text: string }[];
};

export type SceneSpec =
  | IntroScene
  | TourScene
  | PhonesScene
  | StatsScene
  | OutroScene
  | ChatScene
  | FlowScene
  | FeaturesScene;

export type Story = {
  /** Екрани для фонових «стін» і колажів: знімок і місце на сторінці (CSS px від верху). */
  wall: { shot: string; offsetY?: number }[];
  scenes: SceneSpec[];
};

export type LogoProps = {
  fontSize: number;
  /** 0…1: логотип «збирається»; без значення показується готовим. */
  progress?: number;
};

export type VideoProject = {
  /** Назва теки в public/ та src/projects/. */
  id: string;
  fps: number;
  width: number;
  height: number;
  theme: Theme;
  fonts: FontFace[];
  sound: boolean;
  shots: Record<string, Shot>;
  Logo: React.FC<LogoProps>;
  story: Story;
  /** Дані картки-прев'ю роботи для портфоліо. */
  card: {
    /** Назва роботи великими літерами картки. */
    title: string;
    /** Один рядок: що це. */
    subtitle: string;
    /** 2–4 короткі мітки: стек або тип роботи. */
    tags: string[];
  };
};

// ───────────── Шаблон: як сценарій виглядає. ─────────────

export type SceneProps<S extends SceneSpec> = { scene: S };

export type Enter = "fade" | "slide-left" | "slide-up" | "leak" | "cut";

export type Template = {
  id: string;
  /** Назва й короткий опис для людини (README, Studio). */
  name: string;
  description: string;
  /** Довжина переходів fade/slide у кадрах. */
  transitionFrames: number;
  /** Сцени, яких шаблон не вміє, у відео пропускаються. */
  scenes: {
    intro: React.FC<SceneProps<IntroScene>>;
    stats: React.FC<SceneProps<StatsScene>>;
    outro: React.FC<SceneProps<OutroScene>>;
    tour?: React.FC<SceneProps<TourScene>>;
    phones?: React.FC<SceneProps<PhonesScene>>;
    chat?: React.FC<SceneProps<ChatScene>>;
    flow?: React.FC<SceneProps<FlowScene>>;
    features?: React.FC<SceneProps<FeaturesScene>>;
  };
  /**
   * Картка-прев'ю роботи в стилі шаблону: композиція COVER_SIZE, зациклена на COVER_FRAMES кадрів
   * (кадр 0 збігається з кадром COVER_FRAMES). Дані бере з useProject(): card, Logo, shots, theme.
   */
  Cover: React.FC;
  /** Кадр, який зберігається як нерухома картинка-прев'ю. */
  coverFrame: number;
  /** Як сцена змінює попередню. */
  enter: (scene: SceneSpec, index: number, previous: SceneSpec) => Enter;
};

export const COVER_SIZE = { width: 1600, height: 1000 } as const;
export const COVER_FRAMES = 120;
