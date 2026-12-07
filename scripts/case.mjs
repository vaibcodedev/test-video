// Ролик кейсу, петля й картка для портфоліо:
//   node scripts/case.mjs <адреса сайту | id проєкту> [--preview] [--concurrency=2]
// Тексти й порядок сцен — src/projects/<id>/case.json; якщо його немає, створюється чернетка.
// --preview: лише по одному стоп-кадру на сцену (швидка перевірка перед рендером).
import fs from "node:fs";
import path from "node:path";

import {
  concurrencyOf,
  idFromUrl,
  parseArgs,
  PROJECTS_DIR,
  ROOT,
  run,
  toUrl,
} from "./lib/common.mjs";
import { short } from "./lib/scaffold.mjs";

const { flags, positional } = parseArgs(process.argv.slice(2));
const [target] = positional;

function fail(message) {
  console.error(message);
  process.exit(1);
}
if (!target)
  fail(
    "npm run case -- <адреса сайту | id проєкту> [--preview] [--concurrency=2]",
  );
const concurrency = concurrencyOf(flags);

const url = toUrl(target);
const id =
  typeof flags.id === "string" ? flags.id : url ? idFromUrl(url) : target;
const dir = path.join(PROJECTS_DIR, id);
const shotsFile = path.join(dir, "shots.json");
const caseFile = path.join(dir, "case.json");
const readJson = (file, fallback) =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
const readText = (file) =>
  fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";

// Проєкту ще немає — його створює й знімає make.mjs (сайт за адресою або картинки з input/<id>).
if (Object.keys(readJson(shotsFile, {})).length === 0 || flags.recapture) {
  const args = ["scripts/make.mjs", target, "--no-render"];
  if (flags.recapture) args.push("--recapture");
  if (typeof flags.id === "string") args.push(`--id=${flags.id}`);
  run(process.execPath, args);
}

const shots = readJson(shotsFile, {});
const theme = readText(path.join(dir, "theme.ts"));
const color = (name, fallback) =>
  new RegExp(`\\b${name}"?:\\s*"(#[0-9a-fA-F]{6})"`).exec(theme)?.[1] ??
  fallback;

/** Чернетка: головна, ще дві сторінки, телефони, фінал. Кліки й панелі додаються вручну. */
function draft() {
  const project = readText(path.join(dir, "project.ts"));
  const card = /card:\s*\{([\s\S]*?)\n\s*\}/.exec(project)?.[1] ?? "";
  const field = (name) => {
    const found = new RegExp(`\\b${name}"?:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(
      card,
    );
    return found ? JSON.parse(found[1]) : "";
  };
  const title = field("title") || id;
  const subtitle = field("subtitle");
  const tagList = /\btags"?:\s*\[([\s\S]*?)\]/.exec(card)?.[1] ?? "";
  const tags = [...tagList.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);

  const meta = readJson(path.join(dir, "capture.json"), {}).meta;
  const pageTitle = (name) => {
    const page = meta?.pages?.find((item) => item.shot === name);
    return short(
      (page?.label || Object.values(page?.headings ?? {})[0] || name).replace(
        /​/g,
        "",
      ),
      34,
    );
  };
  const desktop = Object.keys(shots).filter((name) => shots[name].width >= 600);
  const mobile = Object.keys(shots).filter((name) => shots[name].width < 600);

  const scenes = desktop.slice(0, 3).map((shot, index) =>
    index === 0
      ? {
          type: "screen",
          label: title,
          title: short(subtitle || title, 44),
          shot,
        }
      : { type: "screen", title: pageTitle(shot), shot },
  );
  if (mobile.length)
    scenes.push({
      type: "phones",
      title: "Зручно з телефону",
      shots: mobile.slice(0, 3),
    });
  scenes.push({ type: "end", title, chips: tags });

  return {
    color: color("accent", "#f5a623"),
    scenes,
    cover: { desktop: desktop[0], mobile: mobile[0] },
  };
}

if (!fs.existsSync(caseFile)) {
  fs.writeFileSync(caseFile, JSON.stringify(draft(), null, 2) + "\n");
  console.log(`✓ Створено чернетку src/projects/${id}/case.json`);
}

let data;
try {
  data = readJson(caseFile);
} catch (error) {
  fail(`Помилка в src/projects/${id}/case.json: ${error.message}`);
}

// Перевірка до рендера: зрозуміле повідомлення замість помилки з браузера.
const TYPES = ["screen", "click", "panel", "phones", "end"];
const problems = [];
const checkShot = (name, where) => {
  if (!shots[name])
    problems.push(
      `${where}: немає знімка «${name}». Є: ${Object.keys(shots).join(", ")}`,
    );
  return shots[name];
};
const checkSpot = (shot, name, where) => {
  const found = checkShot(shot, where);
  if (found && !found.hotspots[name])
    problems.push(
      `${where}: у знімку «${shot}» немає елемента «${name}». Є: ${Object.keys(found.hotspots).join(", ") || "жодного"}`,
    );
};
if (!/^#[0-9a-f]{6}$/i.test(data.color ?? ""))
  problems.push("color має бути у вигляді #rrggbb");
if (!data.scenes?.length) problems.push("scenes порожній");
for (const [index, scene] of (data.scenes ?? []).entries()) {
  const where = `сцена ${index + 1} (${scene.type})`;
  if (!TYPES.includes(scene.type)) {
    problems.push(`${where}: невідомий type. Є: ${TYPES.join(", ")}`);
    continue;
  }
  if (typeof scene.title !== "string") problems.push(`${where}: немає title`);
  if (scene.type === "screen") {
    if (scene.focus) checkSpot(scene.shot, scene.focus, where);
    else checkShot(scene.shot, where);
  }
  if (scene.type === "click") {
    checkSpot(scene.shot, scene.click, where);
    if (scene.after) checkShot(scene.after, where);
  }
  if (scene.type === "panel") checkSpot(scene.shot, scene.element, where);
  if (scene.type === "phones") {
    if (!scene.shots?.length) problems.push(`${where}: порожній shots`);
    for (const name of scene.shots ?? []) checkShot(name, where);
  }
}
for (const name of Object.values(data.cover ?? {}))
  if (name) checkShot(name, "cover");
if (problems.length)
  fail(
    `Виправте src/projects/${id}/case.json:\n  - ${problems.join("\n  - ")}`,
  );

const outDir = `out/${id}/case`;
fs.mkdirSync(path.join(ROOT, outDir), { recursive: true });
const props = `${outDir}/props.json`;
fs.writeFileSync(
  path.join(ROOT, props),
  JSON.stringify({
    id,
    data: { ...data, cover: data.cover ?? {} },
    shots,
    siteColor: color("page", "#121212"),
  }),
);

const remotion = (command, composition, output, extra = []) =>
  run(
    "npx",
    [
      "remotion",
      command,
      "src/case/index.tsx",
      composition,
      output,
      `--props=${props}`,
      "--log=error",
      ...extra,
    ],
    { shell: true },
  );

if (flags.preview) {
  // Кадр ближче до кінця сцени: на ньому все вже з'явилося.
  const SECONDS = { screen: 3.5, click: 4, panel: 3, phones: 3.5, end: 3.5 };
  let start = 0;
  for (const [index, scene] of data.scenes.entries()) {
    const length = Math.round((scene.seconds ?? SECONDS[scene.type]) * 30);
    remotion("still", "case", `${outDir}/preview-${index + 1}.jpg`, [
      `--frame=${start + Math.floor(length * 0.75)}`,
      "--scale=0.5",
    ]);
    start += length;
  }
  remotion("still", "case-cover", `${outDir}/cover.jpg`);
  console.log(`\nСтоп-кадри в ${outDir}/ (preview-N.jpg, cover.jpg)`);
} else {
  const threads = [`--concurrency=${concurrency}`];
  remotion("render", "case", `${outDir}/video.mp4`, threads);
  remotion("still", "case-cover", `${outDir}/cover.jpg`);
  remotion("render", "case-cover", `${outDir}/loop.mp4`, [
    ...threads,
    "--muted",
  ]);
  console.log(`
Готово, ${outDir}/:
  video.mp4  ролик кейсу
  loop.mp4   петля без тексту для сітки робіт
  cover.jpg  картинка-прев'ю
Змінити тексти й порядок: src/projects/${id}/case.json`);
}
