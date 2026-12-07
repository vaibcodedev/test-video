// Файли нового проєкту: тема, логотип, project.ts і сценарій.
import fs from "node:fs";
import path from "node:path";

import { camel, PROJECTS_DIR, registerProject, ROOT } from "./common.mjs";

/** Перший рядок сценарію, поки його не зібрано за справжніми знімками. */
export const DRAFT_MARK = "// ЧЕРНЕТКА";

const rgb = (hex) => {
  const value = hex.replace("#", "");
  const full =
    value.length === 3 ? [...value].map((c) => c + c).join("") : value;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16));
};
const toHex = (parts) =>
  "#" + parts.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const blend = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)];
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
export const isHex = (value) =>
  typeof value === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);

/** Палітра відео з трьох кольорів сайту; решта відтінків — суміші тла й тексту. */
export function palette({ background, text, accent }) {
  const page = isHex(background) ? background : "#121212";
  let ink = isHex(text) ? text : "#f5f5f5";
  if (contrast(page, ink) < 4)
    ink = luminance(page) < 0.4 ? "#f5f5f5" : "#141414";
  const dark = luminance(page) < 0.4;
  const fallback = dark ? "#f5a623" : "#2f6bff";
  const chosen =
    isHex(accent) && contrast(accent, page) >= 1.6 ? accent : fallback;
  return {
    page,
    card: blend(page, ink, dark ? 0.06 : 0.04),
    chip: blend(page, ink, dark ? 0.14 : 0.1),
    line: blend(page, ink, dark ? 0.12 : 0.14),
    ink,
    muted: blend(ink, page, 0.4),
    accent: chosen,
    onAccent: luminance(chosen) > 0.4 ? "#121212" : "#ffffff",
  };
}

export const short = (text, max) => {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return (
    cut.slice(0, space > max * 0.6 ? space : max).replace(/[\s.,;:—–-]+$/, "") +
    "…"
  );
};

const themeSource = (
  colors,
) => `import type { FontFace, Theme } from "../../engine/types";

// Кольори зібрано автоматично; шрифти — стандартні для всіх автопроєктів (public/<id>/fonts).
export const THEME: Theme = {
  colors: ${JSON.stringify(colors)},
  fonts: { head: "Unbounded", text: "Onest" },
};

// Діапазони ті самі, що в @fontsource-variable: без них другий файл родини перекрив би перший.
const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const CYRILLIC = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";

export const FONTS: FontFace[] = [
  { family: "Unbounded", file: "unbounded-latin-wght-normal.woff2", weight: "200 900", unicodeRange: LATIN },
  { family: "Unbounded", file: "unbounded-cyrillic-wght-normal.woff2", weight: "200 900", unicodeRange: CYRILLIC },
  { family: "Onest", file: "onest-latin-wght-normal.woff2", weight: "100 900", unicodeRange: LATIN },
  { family: "Onest", file: "onest-cyrillic-wght-normal.woff2", weight: "100 900", unicodeRange: CYRILLIC },
];
`;

const logoSource = (name) => `import { ramp } from "../../engine/motion";
import type { LogoProps } from "../../engine/types";
import { THEME } from "./theme";

const NAME = ${JSON.stringify(name)};

/** Текстовий логотип: progress 0…1 проявляє назву, наприкінці з'являється акцентна крапка. */
export const Logo: React.FC<LogoProps> = ({ fontSize, progress = 1 }) => {
  const text = ramp(progress, 0, 0.7);
  const dot = ramp(progress, 0.55, 1);

  return (
    <div
      style={{
        fontFamily: THEME.fonts.head,
        fontWeight: 600,
        fontSize,
        lineHeight: 1,
        letterSpacing: "-0.035em",
        color: THEME.colors.ink,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          display: "inline-block",
          opacity: text,
          translate: \`\${(text - 1) * 0.24}em 0px\`,
        }}
      >
        {NAME}
      </span>
      <span
        style={{
          display: "inline-block",
          color: THEME.colors.accent,
          opacity: dot,
          scale: dot,
        }}
      >
        .
      </span>
    </div>
  );
};
`;

const projectSource = (
  id,
  card,
) => `import { loadProjectFonts } from "../../engine/project";
import type { Shot, VideoProject } from "../../engine/types";
import { Logo } from "./Logo";
import shots from "./shots.json";
import { STORY } from "./story";
import { FONTS, THEME } from "./theme";

export const ${camel(id)}: VideoProject = {
  id: ${JSON.stringify(id)},
  fps: 30,
  width: 1920,
  height: 1080,
  theme: THEME,
  fonts: FONTS,
  sound: true,
  shots: shots as Record<string, Shot>,
  Logo,
  story: STORY,
  // Картка-прев'ю: назва, один рядок опису й 2–4 мітки (стек або тип роботи) — правте під себе.
  card: ${JSON.stringify(card)},
};

loadProjectFonts(${camel(id)});
`;

const storySource = (story, draft) => `${
  draft
    ? `${DRAFT_MARK}: сценарій збирається наново після зйомки сторінок.\n`
    : ""
}import type { Story } from "../../engine/types";

// Сценарій зібрано автоматично — правте сміливо: тексти, порядок, тривалість (30 кадрів = 1 с),
// кліки й виноски. Довідник полів — README, розділ «Як покращити відео».
export const STORY: Story = ${JSON.stringify(story)};
`;

async function pretty(file) {
  const prettier = await import("prettier");
  const source = fs.readFileSync(file, "utf8");
  const options = (await prettier.resolveConfig(file)) ?? {};
  fs.writeFileSync(
    file,
    await prettier.format(source, { ...options, filepath: file }),
  );
}

export async function writeStory(id, story, draft = false) {
  const file = path.join(PROJECTS_DIR, id, "story.ts");
  fs.writeFileSync(file, storySource(story, draft));
  await pretty(file);
}

/** Усе, крім знімків: тека проєкту, шрифти й рядок у src/projects/index.ts. */
export async function writeProject(
  id,
  { colors, logo, card, story, shots, draft },
) {
  const fonts = path.join(ROOT, "public", "ionov-store", "fonts");
  if (!fs.existsSync(fonts))
    throw new Error(
      "Немає шрифтів public/ionov-store/fonts — нові проєкти копіюють їх звідти",
    );
  const dir = path.join(PROJECTS_DIR, id);
  fs.mkdirSync(dir, { recursive: true });
  const write = (name, text) => fs.writeFileSync(path.join(dir, name), text);
  write("theme.ts", themeSource(colors));
  write("Logo.tsx", logoSource(logo));
  write("project.ts", projectSource(id, card));
  write("shots.json", JSON.stringify(shots ?? {}, null, 2) + "\n");
  for (const name of ["theme.ts", "Logo.tsx", "project.ts"])
    await pretty(path.join(dir, name));
  await writeStory(id, story, draft);
  fs.cpSync(fonts, path.join(ROOT, "public", id, "fonts"), { recursive: true });
  registerProject(id);
}

const number = (index) => String(index + 1).padStart(2, "0");

/** Сценарій сайту: вступ, по сцені на кожну зняту сторінку, телефони, фінал. Без вигаданих цифр. */
export function siteStory(meta, shots) {
  const scenes = [
    {
      kind: "intro",
      durationInFrames: 105,
      subtitle: short(meta.description, 60) || meta.host,
      chips: meta.tags,
    },
  ];
  const wall = [];
  let index = 0;

  for (const page of meta.pages) {
    const shot = shots[page.shot];
    if (!shot) continue;
    const marks = Object.entries(page.headings).filter(
      ([name]) => shot.hotspots[name],
    );
    wall.push({ shot: page.shot });
    for (const [name] of marks) {
      const offsetY = Math.round(
        Math.max(0, Math.min(shot.hotspots[name].y - 120, shot.height - 900)),
      );
      if (offsetY > 300) wall.push({ shot: page.shot, offsetY });
    }
    scenes.push({
      kind: "tour",
      index: number(index++),
      title: short(page.label, 28) || "Головна",
      text: short(page.description, 90),
      tab: short(page.title, 44) || meta.title,
      beats: [
        { shot: page.shot, durationInFrames: marks.length ? 60 : 100 },
        ...marks.map(([name, text]) => ({
          shot: page.shot,
          durationInFrames: 100,
          scrollTo: name,
          callout: { target: name, title: short(text, 44) },
        })),
      ],
    });
  }

  const phones = meta.phones
    .map((page) => ({ page, shot: shots[page.shot] }))
    .filter(({ shot }) => shot)
    .map(({ page, shot }) => {
      const mark = Object.keys(page.headings)
        .filter((name) => shot.hotspots[name])
        .at(-1);
      return {
        beats: mark
          ? [
              { shot: page.shot, durationInFrames: 60 },
              { shot: page.shot, durationInFrames: 120, scrollTo: mark },
            ]
          : [{ shot: page.shot, durationInFrames: 180 }],
      };
    });
  if (phones.length)
    scenes.push({
      kind: "phones",
      index: number(index++),
      title: "Адаптив",
      text: "Той самий сайт на телефоні",
      durationInFrames: 180,
      phones,
    });

  scenes.push({
    kind: "outro",
    durationInFrames: 85,
    text: short(meta.description, 60) || meta.title,
  });
  return { wall: wall.slice(0, 12), scenes };
}

/** Сценарій із готових картинок: широкі йдуть сценами по одній, вузькі — телефонами по три. */
export function imageStory(info, items) {
  const scenes = [
    {
      kind: "intro",
      durationInFrames: 105,
      subtitle: info.subtitle || info.title,
      chips: info.tags,
    },
  ];
  const wall = [];
  let index = 0;
  const wide = items.filter((item) => item.desktop);
  const narrow = items.filter((item) => !item.desktop);

  for (const item of wide) {
    wall.push({ shot: item.name });
    for (const stop of item.stops)
      wall.push({ shot: item.name, offsetY: stop.scroll });
    scenes.push({
      kind: "tour",
      index: number(index++),
      title: short(item.caption.title ?? item.label, 28),
      text: short(item.caption.text, 90),
      tab: info.title,
      beats: [
        { shot: item.name, durationInFrames: item.stops.length ? 70 : 100 },
        ...item.stops.map((stop) => ({
          shot: item.name,
          durationInFrames: 80,
          scrollTo: stop.name,
        })),
      ],
    });
  }
  for (let at = 0; at < narrow.length; at += 3) {
    const group = narrow.slice(at, at + 3);
    const caption = group.find((item) => item.caption.title)?.caption ?? {};
    scenes.push({
      kind: "phones",
      index: number(index++),
      title: short(caption.title ?? "На телефоні", 28),
      text: short(caption.text, 90),
      durationInFrames: 180,
      phones: group.map((item) => ({
        beats: item.stops.length
          ? [
              { shot: item.name, durationInFrames: 70 },
              {
                shot: item.name,
                durationInFrames: 110,
                scrollTo: item.stops.at(-1).name,
              },
            ]
          : [{ shot: item.name, durationInFrames: 180 }],
      })),
    });
  }
  scenes.push({
    kind: "outro",
    durationInFrames: 85,
    text: info.subtitle || info.title,
  });
  return { wall: wall.slice(0, 12), scenes };
}
