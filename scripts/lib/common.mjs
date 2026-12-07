// Спільне для scripts/*.mjs: шляхи, браузер, шаблони, реєстрація проєкту.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
export const PROJECTS_DIR = path.join(ROOT, "src", "projects");
export const TEMPLATES_DIR = path.join(ROOT, "src", "engine", "templates");

export const camel = (value) =>
  value.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());

export async function launch() {
  const { chromium } = await import("playwright-core");
  // Беремо браузер, який уже стоїть у системі: окремо нічого не завантажується.
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Наступний канал.
    }
  }
  throw new Error("Не знайдено ні Chrome, ні Edge.");
}

/** Шаблони в порядку src/engine/templates/index.ts: місце в масиві — це номер шаблону. */
export function listTemplates() {
  const source = fs.readFileSync(path.join(TEMPLATES_DIR, "index.ts"), "utf8");
  const list = /TEMPLATES[^=]*=\s*\[([^\]]*)\]/.exec(source);
  if (!list)
    throw new Error("У templates/index.ts не знайдено масив TEMPLATES");
  return list[1]
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((id, index) => {
      const file = path.join(TEMPLATES_DIR, id, "index.tsx");
      const text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
      return {
        id,
        number: index + 1,
        name: /\bname:\s*"([^"]*)"/.exec(text)?.[1] ?? id,
        coverFrame: Number(/coverFrame:\s*(\d+)/.exec(text)?.[1] ?? 60),
      };
    });
}

/** Шаблон за номером («2») або назвою теки («glass»). */
export function resolveTemplate(value = "1") {
  const templates = listTemplates();
  const found = /^\d+$/.test(value)
    ? templates[Number(value) - 1]
    : templates.find((template) => template.id === value);
  if (!found) {
    console.error(
      `Немає шаблону «${value}». Є: ${templates.map((t) => `${t.number} — ${t.id}`).join(", ")}`,
    );
    process.exit(1);
  }
  return found;
}

/** Дописує проєкт у src/projects/index.ts; якщо він там уже є — нічого не робить. */
export function registerProject(id) {
  const indexFile = path.join(PROJECTS_DIR, "index.ts");
  let index = fs.readFileSync(indexFile, "utf8");
  if (index.includes(`"./${id}/project"`)) return;
  const lastImport = [...index.matchAll(/^import .*;$/gm)].at(-1);
  if (!lastImport)
    throw new Error("У src/projects/index.ts не знайдено імпортів");
  const insertAt = lastImport.index + lastImport[0].length;
  index =
    index.slice(0, insertAt) +
    `\nimport { ${camel(id)} } from "./${id}/project";` +
    index
      .slice(insertAt)
      .replace(
        /(PROJECTS: VideoProject\[\] = \[)([^\]]*)\]/,
        (_, head, list) => {
          const items = list
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
          return `${head}${[...items, camel(id)].join(", ")}]`;
        },
      );
  fs.writeFileSync(indexFile, index);
}

export function run(command, args, { shell = false } = {}) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

/** Прапорці «--name» і «--name=value» окремо від позиційних аргументів. */
export function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (const arg of argv) {
    const flag = /^--([a-z-]+)(?:=(.*))?$/.exec(arg);
    if (flag) flags[flag[1]] = flag[2] ?? true;
    else positional.push(arg);
  }
  return { flags, positional };
}

export function concurrencyOf(flags) {
  const value = flags.concurrency ?? "2";
  if (!/^[1-9]\d*$/.test(String(value))) {
    console.error("--concurrency має бути цілим числом від 1");
    process.exit(1);
  }
  return String(value);
}

export function toUrl(value) {
  if (/^https?:\/\//i.test(value)) return new URL(value);
  if (/^(localhost|\d+\.\d+\.\d+\.\d+)(:\d+)?(\/|$)/i.test(value))
    return new URL(`http://${value}`);
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/|$)/.test(value))
    return new URL(`https://${value}`);
  return null;
}

export function idFromUrl(url) {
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
