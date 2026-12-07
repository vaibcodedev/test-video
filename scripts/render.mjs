// Рендерить відео проєкту в обраному шаблоні:
//   node scripts/render.mjs <project> [шаблон: номер 1–6 або назва = 1] [--concurrency=2] [--cover-only]
// Композиції називаються «<project>-<template>» і «<project>-<template>-cover» (src/Root.tsx).
// Результат у out/<project>/:
//   <project>-<template>.mp4        відео 1080p
//   <project>-<template>-720.mp4    легка версія для сайту
//   <project>-<template>-cover.jpg  картка-прев'ю (кадр coverFrame шаблону)
//   <project>-<template>-cover.mp4  та сама картка, зациклена
import fs from "node:fs";
import path from "node:path";

import {
  concurrencyOf,
  parseArgs,
  PROJECTS_DIR,
  resolveTemplate,
  ROOT,
  run,
} from "./lib/common.mjs";

const USAGE =
  "node scripts/render.mjs <project> [шаблон: номер або назва = 1] [--concurrency=2] [--cover-only]";
const { flags, positional } = parseArgs(process.argv.slice(2));
const [project, templateArg] = positional;

if (!project) {
  console.error(`Вкажіть проєкт: ${USAGE}`);
  process.exit(1);
}
if (!fs.existsSync(path.join(PROJECTS_DIR, project, "project.ts"))) {
  console.error(`Немає проєкту src/projects/${project}. ${USAGE}`);
  process.exit(1);
}
const template = resolveTemplate(templateArg);
// Два потоки за замовчуванням: рендер не забирає весь процесор.
const concurrency = concurrencyOf(flags);

const remotion = (args) => run("npx", ["remotion", ...args], { shell: true });

const outDir = `out/${project}`;
fs.mkdirSync(path.join(ROOT, outDir), { recursive: true });
const composition = `${project}-${template.id}`;
// Номер шаблону в назві файла: за ним видно, яким шаблоном зібрано відео.
const file = `${project}-${template.number}-${template.id}`;
const full = `${outDir}/${file}-video.mp4`;
const small = `${outDir}/${file}-video-720.mp4`;
const cover = `${outDir}/${file}-cover-photo.jpg`;
const loop = `${outDir}/${file}-cover-animation.mp4`;
const files = [];

// Пам'ятка поруч із файлами: що з них відео, що обкладинка.
const LEGEND =
  "Имя файла: <проект>-<номер шаблона>-<шаблон>-<что это>\n\n...-video.mp4            ВИДЕО, 1920x1080, со звуком — оригинал\n...-video-720.mp4        ВИДЕО, лёгкая версия 1280x720 — её ставить на сайт\n...-cover-photo.jpg      ОБЛОЖКА-ФОТО, 1600x1000 — картинка-превью работы\n...-cover-animation.mp4  ОБЛОЖКА-АНИМАЦИЯ, 4 секунды по кругу — превью при наведении\n\nШаблоны: 1 layers «Розбір на шари», 2 glass «Скляна вежа», 3 orbit «Орбіта шарів»,\n4 deck «Колода», 5 tunnel «Тунель», 6 signal «Сигнал» (для работ без скриншотов).\n";

if (!flags["cover-only"]) {
  remotion(["render", composition, full, `--concurrency=${concurrency}`]);
  // Версія 720p — перекодування готового файлу: рендер із дробовим --scale падає на непарних розмірах.
  remotion([
    "ffmpeg",
    "-y",
    "-loglevel",
    "error",
    "-i",
    full,
    "-vf",
    '"scale=1280:720:flags=lanczos"',
    "-c:v",
    "libx264",
    "-crf",
    "23",
    "-preset",
    "slow",
    "-threads",
    concurrency,
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    small,
  ]);
  files.push(full, small);
}

remotion([
  "still",
  `${composition}-cover`,
  cover,
  `--frame=${template.coverFrame}`,
  "--image-format=jpeg",
  "--jpeg-quality=92",
]);
remotion([
  "render",
  `${composition}-cover`,
  loop,
  `--concurrency=${concurrency}`,
]);
files.push(cover, loop);

fs.writeFileSync(path.join(ROOT, outDir, "ЧТО-ЕСТЬ-ЧТО.txt"), LEGEND);

console.log(`\nГотово — шаблон №${template.number} «${template.name}»:`);
for (const file of files) {
  const size = fs.statSync(path.join(ROOT, file)).size;
  console.log(`  ${file}  ${(size / 1024 / 1024).toFixed(1)} МБ`);
}
