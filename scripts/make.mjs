// Одна команда від посилання (або теки з картинками) до готового відео:
//   node scripts/make.mjs <адреса сайту | id проєкту> [шаблон: номер 1–6 або назва = 1]
//
//   адреса сайту  — проєкт створюється сам: сторінки з меню, кольори, заголовки, знімки, сценарій;
//   id проєкту    — готовий src/projects/<id> або тека input/<id>/ з картинками (PNG, JPG)
//                   і необов'язковим project.json {title, subtitle, tags, accent,
//                   captions: {"<файл>": {title, text, device: "desktop" | "mobile"}}}.
//
// Прапорці: --no-render (лише створити й зняти), --recapture (зняти сторінки наново),
// --fresh (зібрати проєкт з нуля), --id=<id> (своя назва проєкту), --concurrency=<n> (потоків рендера, 2).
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
import {
  DRAFT_MARK,
  imageStory,
  isHex,
  palette,
  short,
  siteStory,
  writeProject,
  writeStory,
} from "./lib/scaffold.mjs";

const USAGE = `npm run make -- <адреса сайту | id проєкту> [шаблон 1–6 = 1]
  npm run make -- https://my-site.com 2      сайт за посиланням, шаблон №2
  npm run make -- my-app 4                   картинки з input/my-app/, шаблон №4
  прапорці: --no-render  --recapture  --fresh  --id=<id>  --concurrency=<n>`;

function fail(message) {
  console.error(`${message}\n\n${USAGE}`);
  process.exit(1);
}

const { flags, positional } = parseArgs(process.argv.slice(2));
const [target, templateArg] = positional;
if (!target) fail("Вкажіть адресу сайту або id проєкту.");
const template = resolveTemplate(templateArg);
const concurrency = concurrencyOf(flags);

function toUrl(value) {
  if (/^https?:\/\//i.test(value)) return new URL(value);
  if (/^(localhost|\d+\.\d+\.\d+\.\d+)(:\d+)?(\/|$)/i.test(value))
    return new URL(`http://${value}`);
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/|$)/.test(value))
    return new URL(`https://${value}`);
  return null;
}

function idFromUrl(url) {
  const host = url.hostname.replace(/^www\./, "");
  const local = host === "localhost" || /^[\d.]+$/.test(host);
  const labels = host.split(".");
  // «my-site.com» → «my-site»; у локальної адреси порт — єдине, що відрізняє один сайт від іншого.
  const base = local
    ? [...labels, url.port].filter(Boolean).join("-")
    : labels.slice(0, Math.max(1, labels.length - 1)).join("-");
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return /^[a-z]/.test(slug) ? slug : `site-${slug}`;
}

const url = toUrl(target);
const id =
  typeof flags.id === "string" ? flags.id : url ? idFromUrl(url) : target;
if (!/^[a-z][a-z0-9-]*$/.test(id))
  fail(
    `Назва проєкту «${id}» має бути латиницею через дефіс, наприклад my-site.`,
  );

const projectDir = path.join(PROJECTS_DIR, id);
const publicDir = path.join(ROOT, "public", id);
const inputDir = path.join(ROOT, "input", id);
const shotsFile = path.join(projectDir, "shots.json");
const captureFile = path.join(projectDir, "capture.json");
const storyFile = path.join(projectDir, "story.ts");
const images = fs.existsSync(inputDir)
  ? fs
      .readdirSync(inputDir)
      .filter((name) => /\.(png|jpe?g)$/i.test(name))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  : [];

const readJson = (file, fallback) =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
const words = (value) =>
  value
    .replace(/^\d+[\s._-]*/, "")
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/^./, (letter) => letter.toUpperCase());

// ───────────── Проєкт із сайту ─────────────

async function createFromSite() {
  console.log(`Оглядаю ${url.href} …`);
  const { scanSite } = await import("./lib/scan.mjs");
  const site = await scanSite(url.href);
  const home = site.pages[0];
  const title =
    home.siteName || home.title.split(/\s+[|–—·•:-]\s+/)[0] || site.host;
  const pages = site.pages.map((page, index) => ({
    ...page,
    shot:
      index === 0
        ? "home"
        : page.path
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || `page-${index}`,
    headings: Object.fromEntries(
      page.headings.map((heading, at) => [`s${at + 1}`, heading]),
    ),
  }));
  const selectors = (page) =>
    Object.fromEntries(
      Object.entries(page.headings).map(([name, heading]) => [
        name,
        heading.selector,
      ]),
    );
  const header = home.hasHeader ? { header: "header" } : {};
  const mobile = pages.slice(0, 3);

  const capture = {
    baseUrl: site.origin,
    colorScheme: "light",
    locale: home.lang || "en-US",
    hideScrollbar: true,
    devices: {
      desktop: { width: 1440, height: 900, dpr: 2 },
      mobile: { width: 390, height: 844, dpr: 3, mobile: true },
    },
    hotspots: { desktop: header, mobile: header },
    shots: [
      ...pages.map((page) => ({
        name: page.shot,
        device: "desktop",
        url: page.path,
        fullPage: true,
        maxHeight: 6000,
        hotspots: selectors(page),
      })),
      ...mobile.map((page) => ({
        name: `m-${page.shot}`,
        device: "mobile",
        url: page.path,
        fullPage: true,
        maxHeight: 3200,
        hotspots: selectors(page),
      })),
    ],
    // Тексти, знайдені на сайті: з них make.mjs збирає сценарій. Зйомці цей блок не потрібен.
    meta: {
      title,
      host: site.host,
      description: home.description,
      tags: ["Вебсайт", site.host],
      pages: pages.map((page, index) => ({
        shot: page.shot,
        label: page.label,
        title: page.title,
        // Опис, однаковий на всіх сторінках, нічого не каже про саму сторінку.
        description:
          index === 0 || page.description === home.description
            ? ""
            : page.description,
        headings: Object.fromEntries(
          Object.entries(page.headings).map(([name, heading]) => [
            name,
            heading.text,
          ]),
        ),
      })),
    },
  };
  capture.meta.phones = mobile.map((page, index) => ({
    ...capture.meta.pages[index],
    shot: `m-${page.shot}`,
  }));

  await writeProject(id, {
    colors: palette(site.look),
    logo: title.length <= 16 ? title : words(id),
    card: {
      title: short(title, 32),
      subtitle: short(home.description, 70) || site.host,
      tags: capture.meta.tags,
    },
    story: siteStory(capture.meta, {}),
    draft: true,
  });
  fs.writeFileSync(captureFile, JSON.stringify(capture, null, 2) + "\n");
  console.log(
    `✓ Проєкт ${id}: «${title}», сторінок — ${pages.length} (${pages.map((page) => page.path).join(", ")})`,
  );
}

// ───────────── Проєкт із картинок ─────────────

/** Ширина й висота PNG або JPEG із заголовка файлу. */
function imageSize(buffer, name) {
  if (buffer.readUInt32BE(0) === 0x89504e47)
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  if (buffer.readUInt16BE(0) === 0xffd8) {
    let at = 2;
    while (at + 9 < buffer.length) {
      if (buffer[at] !== 0xff) {
        at++;
        continue;
      }
      const marker = buffer[at + 1];
      // SOF0…SOF15 несуть розмір кадру; C4, C8 і CC — службові таблиці з тим самим префіксом.
      if (
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc
      )
        return {
          width: buffer.readUInt16BE(at + 7),
          height: buffer.readUInt16BE(at + 5),
        };
      if (
        marker === 0xff ||
        marker === 0x01 ||
        (marker >= 0xd0 && marker <= 0xd9)
      )
        at += marker === 0xff ? 1 : 2;
      else at += 2 + buffer.readUInt16BE(at + 2);
    }
  }
  throw new Error(
    `${name}: не вдалося прочитати розмір (потрібен PNG або JPEG)`,
  );
}

async function createFromImages() {
  const info = readJson(path.join(inputDir, "project.json"), {});
  const title = info.title || words(id);
  const captions = info.captions ?? {};
  const shotsDir = path.join(publicDir, "shots");
  fs.mkdirSync(shotsDir, { recursive: true });

  const shots = {};
  const items = [];
  for (const file of images) {
    const ext = path.extname(file).toLowerCase();
    const base = path.basename(file, path.extname(file));
    let name = base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!name || shots[name]) name = `shot-${items.length + 1}`;

    const source = path.join(inputDir, file);
    const size = imageSize(fs.readFileSync(source), file);
    const caption = captions[file] ?? captions[base] ?? {};
    // Довгий знімок усієї сторінки теж вищий, ніж ширший: настільний від телефонного відрізняє ширина в пікселях.
    const desktop = caption.device
      ? caption.device !== "mobile"
      : size.width > size.height || size.width > 1500;
    const width = desktop ? 1440 : 390;
    const dpr = Math.round((size.width / width) * 1000) / 1000;
    const height = Math.round(size.height / dpr);
    const view = desktop ? 900 : 844;
    // Довга картинка отримує умовні «зупинки», щоб сценарій міг прокрутити її до низу.
    const count =
      height > view * 1.25 ? Math.min(3, Math.ceil((height - view) / view)) : 0;
    const stops = Array.from({ length: count }, (_, index) => {
      const scroll = Math.round(((height - view) * (index + 1)) / count);
      return { name: `p${index + 1}`, scroll };
    });

    fs.copyFileSync(source, path.join(shotsDir, name + ext));
    shots[name] = {
      file: `${id}/shots/${name}${ext}`,
      width,
      height,
      dpr,
      hotspots: Object.fromEntries(
        stops.map((stop) => [
          stop.name,
          { x: 0, y: stop.scroll + view / 3, w: width, h: view / 3 },
        ]),
      ),
    };
    items.push({
      name,
      desktop,
      stops,
      label: words(base) || name,
      caption,
    });
  }

  const colors = palette({ accent: info.accent });
  if (info.accent && !isHex(info.accent))
    console.warn(
      `  ! accent «${info.accent}» не схожий на #rrggbb — узято стандартний`,
    );
  const tags = Array.isArray(info.tags) ? info.tags.map(String) : [];
  const text = { title, subtitle: info.subtitle ?? "", tags };
  await writeProject(id, {
    colors,
    logo: title.length <= 16 ? title : words(id),
    card: text,
    story: imageStory(text, items),
    shots,
  });
  console.log(
    `✓ Проєкт ${id}: картинок — ${items.length} (широких ${items.filter((item) => item.desktop).length}, вузьких ${items.filter((item) => !item.desktop).length})`,
  );
}

// ───────────── Збирання ─────────────

if (flags.fresh) {
  if (!url && images.length === 0)
    fail(
      "--fresh збирає проєкт наново з адреси сайту або з input/<id>/ — тут немає ні того, ні того.",
    );
  fs.rmSync(projectDir, { recursive: true, force: true });
  fs.rmSync(path.join(publicDir, "shots"), { recursive: true, force: true });
}

if (fs.existsSync(path.join(projectDir, "project.ts"))) {
  console.log(
    `Проєкт ${id} уже є (src/projects/${id}) — беру його як є. Зібрати з нуля: --fresh`,
  );
} else if (url) {
  await createFromSite();
} else if (images.length > 0) {
  await createFromImages();
} else {
  fail(
    `Немає ні проєкту src/projects/${id}, ні картинок у input/${id}/ (PNG, JPG).`,
  );
}

if (fs.existsSync(captureFile)) {
  const captured = Object.keys(readJson(shotsFile, {})).length > 0;
  if (flags.recapture || !captured) {
    console.log(`Знімаю сторінки ${id} …`);
    run(process.execPath, ["scripts/capture.mjs", id]);
  } else {
    console.log("Знімки вже є — пропускаю зйомку. Зняти наново: --recapture");
  }
  const draft =
    fs.existsSync(storyFile) &&
    fs.readFileSync(storyFile, "utf8").startsWith(DRAFT_MARK);
  const meta = readJson(captureFile, {}).meta;
  if (draft && meta) {
    const story = siteStory(meta, readJson(shotsFile, {}));
    await writeStory(id, story);
    console.log(
      `✓ Сценарій: ${story.scenes.map((scene) => scene.kind).join(" → ")} (src/projects/${id}/story.ts)`,
    );
  }
}

const composition = `${id}-${template.id}`;
if (flags["no-render"]) {
  console.log(`
Проєкт готовий, рендер пропущено (--no-render).
  подивитися:   npm run dev   → композиція «${composition}»
  зібрати відео: npm run make -- ${id} ${template.number}`);
} else {
  console.log(`Рендерю «${composition}» у ${concurrency} потоки …`);
  run(process.execPath, [
    "scripts/render.mjs",
    id,
    template.id,
    `--concurrency=${concurrency}`,
  ]);
  console.log(`
Файли лежать у out/${id}/. Змінити тексти, кліки й порядок: src/projects/${id}/story.ts,
потім знову: npm run make -- ${id} ${template.number}`);
}
