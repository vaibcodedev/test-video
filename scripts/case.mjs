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

/** Чернетка: слова з меню, плакат, дві сторінки, телефони, стіна, фінал. */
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
  const clean = (value) =>
    (value ?? "")
      .replace(/\u200b/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const upper = (value) => clean(value).toUpperCase();
  const label = (name) => {
    const page = meta?.pages?.find((item) => item.shot === name);
    return upper(short(clean(page?.label) || name, 18));
  };
  const desktop = Object.keys(shots).filter((name) => shots[name].width >= 600);
  const mobile = Object.keys(shots).filter((name) => shots[name].width < 600);

  const scenes = [];
  const words = (meta?.pages ?? [])
    .map((page) => clean(page.label))
    .filter((word) => word && word.length <= 12)
    .slice(0, 4);
  if (words.length >= 3)
    scenes.push({ type: "words", words: words.map(upper) });

  // Плакат: перші слова опису, по одному-два в рядку.
  const source = clean(subtitle).includes(" ") ? subtitle : title;
  const lines = [];
  for (const word of upper(source).split(" ").slice(0, 5)) {
    const last = lines.length - 1;
    if (last >= 0 && `${lines[last]} ${word}`.length <= 10)
      lines[last] += ` ${word}`;
    else if (lines.length < 3) lines.push(word);
  }
  scenes.push({
    type: "poster",
    lines,
    seal: { text: upper(title), center: String(new Date().getFullYear()) },
  });

  for (const shot of desktop.slice(0, 2))
    scenes.push({ type: "screen", title: `${label(shot)}.`, shot });
  if (mobile.length)
    scenes.push({
      type: "phones",
      title: "У ТЕЛЕФОНІ.",
      shots: mobile.slice(0, 3),
    });
  scenes.push({ type: "wall", title: "УВЕСЬ\nСАЙТ." });
  scenes.push({
    type: "end",
    title: upper(title),
    line: tags.map(upper).join(" · "),
  });

  return { color: color("accent", "#f5a623"), scenes };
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
const checkImage = (file, where) => {
  if (file && !fs.existsSync(path.join(ROOT, "public", file)))
    problems.push(`${where}: немає файлу public/${file}`);
};
const need = (scene, fields, where) => {
  for (const field of fields)
    if (!scene[field]?.length && typeof scene[field] !== "object")
      problems.push(`${where}: немає поля ${field}`);
};

// Що обов'язкове в кожної сцени та скільки ударів (по пів секунди) вона триває.
const TYPES = {
  words: { fields: ["words"], beats: (s) => Math.max(2, s.words.length) },
  poster: { fields: ["lines"], beats: () => 4 },
  variants: {
    fields: ["title", "items"],
    beats: (s) => Math.max(2, s.items.filter((item) => item.image).length) * 2,
  },
  action: { fields: ["title", "button", "panel"], beats: () => 8 },
  screen: { fields: ["title", "shot"], beats: () => 5 },
  phones: { fields: ["title", "shots"], beats: () => 5 },
  wall: { fields: ["title"], beats: () => 6 },
  end: { fields: ["title"], beats: () => 4 },
};

if (!/^#[0-9a-f]{6}$/i.test(data.color ?? ""))
  problems.push("color має бути у вигляді #rrggbb");
if (!data.scenes?.length) problems.push("scenes порожній");
for (const [index, scene] of (data.scenes ?? []).entries()) {
  const where = `сцена ${index + 1} (${scene.type})`;
  const type = TYPES[scene.type];
  if (!type) {
    problems.push(
      `${where}: невідомий type. Є: ${Object.keys(TYPES).join(", ")}`,
    );
    continue;
  }
  const before = problems.length;
  need(scene, type.fields, where);
  if (problems.length > before) continue;
  if (scene.type === "screen") {
    if (scene.focus) checkSpot(scene.shot, scene.focus, where);
    if (scene.click) checkSpot(scene.shot, scene.click, where);
    checkShot(scene.shot, where);
    if (scene.after) checkShot(scene.after, where);
  }
  if (scene.type === "phones")
    for (const name of scene.shots) checkShot(name, where);
  if (scene.type === "wall")
    for (const [name] of scene.tiles ?? []) checkShot(name, where);
  if (scene.type === "variants") {
    if (!scene.items.some((item) => item.image))
      problems.push(`${where}: жоден варіант не має image`);
    for (const item of scene.items) {
      checkImage(item.image, where);
      if (!/^#[0-9a-f]{6}$/i.test(item.color ?? ""))
        problems.push(`${where}: color варіанта має бути #rrggbb`);
    }
  }
  if (scene.type === "action") {
    if (!scene.panel.title) problems.push(`${where}: немає panel.title`);
    checkImage(scene.panel.item?.image, where);
  }
}
if (problems.length)
  fail(
    `Виправте src/projects/${id}/case.json:\n  - ${problems.join("\n  - ")}`,
  );

// 60 кадрів за секунду, удар — 30 кадрів.
const frames = data.scenes.map((scene) =>
  scene.seconds
    ? Math.round(scene.seconds * 60)
    : TYPES[scene.type].beats(scene) * 30,
);

const outDir = `out/${id}/case`;
fs.mkdirSync(path.join(ROOT, outDir), { recursive: true });
const props = `${outDir}/props.json`;
fs.writeFileSync(
  path.join(ROOT, props),
  JSON.stringify({
    id,
    data,
    shots,
    siteColor: color("page", "#121212"),
    frames,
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
  let start = 0;
  for (const [index, length] of frames.entries()) {
    remotion("still", "case", `${outDir}/preview-${index + 1}.jpg`, [
      `--frame=${start + Math.floor(length * 0.7)}`,
      "--scale=0.5",
    ]);
    start += length;
  }
  remotion("still", "case-cover", `${outDir}/cover.jpg`);
  console.log(`\nСтоп-кадри в ${outDir}/ (preview-N.jpg, cover.jpg)`);
} else {
  const render = [`--concurrency=${concurrency}`, "--muted"];
  remotion("render", "case", `${outDir}/video.mp4`, render);
  remotion("still", "case-cover", `${outDir}/cover.jpg`);
  // Петля для сітки робіт показується дрібно: половинний розмір легший і рендериться швидше.
  remotion("render", "case-cover", `${outDir}/loop.mp4`, [
    ...render,
    "--scale=0.5",
    "--crf=24",
  ]);
  console.log(`
Готово, ${outDir}/:
  video.mp4  ролик кейсу (без звуку)
  loop.mp4   петля без тексту для сітки робіт
  cover.jpg  картинка-прев'ю
Змінити тексти й порядок: src/projects/${id}/case.json`);
}
