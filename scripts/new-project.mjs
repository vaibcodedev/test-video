// Створює новий проєкт відео з наявного: node scripts/new-project.mjs <new-id> [звідки=ionov-store]
// Копіює src/projects/<звідки> і шрифти, реєструє проєкт у src/projects/index.ts.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [id, from = "ionov-store"] = process.argv.slice(2);

if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) {
  console.error(
    "Вкажіть ідентифікатор латиницею через дефіс: node scripts/new-project.mjs my-site",
  );
  process.exit(1);
}

const camel = (value) =>
  value.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());
const source = path.join(ROOT, "src", "projects", from);
const target = path.join(ROOT, "src", "projects", id);
if (!fs.existsSync(source)) throw new Error(`Немає проєкту-зразка ${from}`);
if (fs.existsSync(target)) throw new Error(`Проєкт ${id} уже існує`);

fs.cpSync(source, target, { recursive: true });
const fonts = path.join(ROOT, "public", from, "fonts");
if (fs.existsSync(fonts))
  fs.cpSync(fonts, path.join(ROOT, "public", id, "fonts"), { recursive: true });

// project.ts: новий ідентифікатор і назва змінної. Знімки до першої зйомки лишаються зі зразка,
// тому відео відкривається в Studio одразу.
const projectFile = path.join(target, "project.ts");
fs.writeFileSync(
  projectFile,
  fs
    .readFileSync(projectFile, "utf8")
    .replaceAll(camel(from), camel(id))
    .replace(`id: "${from}"`, `id: "${id}"`),
);

const indexFile = path.join(ROOT, "src", "projects", "index.ts");
let index = fs.readFileSync(indexFile, "utf8");
const lastImport = [...index.matchAll(/^import .*;$/gm)].at(-1);
if (!lastImport)
  throw new Error("У src/projects/index.ts не знайдено імпортів");
const insertAt = lastImport.index + lastImport[0].length;
index =
  index.slice(0, insertAt) +
  `\nimport { ${camel(id)} } from "./${id}/project";` +
  index
    .slice(insertAt)
    .replace(/(PROJECTS: VideoProject\[\] = \[)([^\]]*)\]/, (_, head, list) => {
      const items = list
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      return `${head}${[...items, camel(id)].join(", ")}]`;
    });
fs.writeFileSync(indexFile, index);

console.log(`Проєкт ${id} створено з ${from}. Далі:
  1. src/projects/${id}/capture.json — адреса сайту, сторінки, дії й елементи для курсора
  2. src/projects/${id}/theme.ts, Logo.tsx — кольори, шрифти, логотип
  3. npm run capture ${id}     — зняти сторінки (сайт має бути запущений)
  4. src/projects/${id}/story.ts — сцени, біти й тексти (назви знімків і елементів із capture.json)
  5. npm run dev               — Remotion Studio, композиції «${id}-<шаблон>»
  6. npm run render ${id} layers — готові файли в out/ (другий аргумент — шаблон)`);
