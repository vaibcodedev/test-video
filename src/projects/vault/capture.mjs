// Знімки Vault (Electron) для ролика: зібраний застосунок із ЧИСТОЮ тимчасовою папкою даних
// і демо-набором із його «Тестового режиму». Робоча база й встановлений Vault не чіпаються.
//   node src/projects/vault/capture.mjs                 знімки → public/vault/shots, shots.json
//   node src/projects/vault/capture.mjs --lang=en       англійські знімки → проєкт vault-en. Vault має
//        лише український інтерфейс: тексти на екрані підміняються за en.json перед самим знімком.
//   node src/projects/vault/capture.mjs --explore=<тека>   огляд усіх розділів
// VAULT_DIR — шлях до репозиторію застосунку (типово ~/Desktop/test-all-electrone).
import fs from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { _electron as electron } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const APP = path.resolve(
  process.env.VAULT_DIR ?? path.join(homedir(), "Desktop/test-all-electrone"),
);
const explore = process.argv
  .find((arg) => arg.startsWith("--explore="))
  ?.slice("--explore=".length);

const WIDTH = 1440;
const HEIGHT = 900;
const DPR = 2;
const EN = process.argv.includes("--lang=en");
const ID = EN ? "vault-en" : "vault";
const SHOTS_DIR = path.join(ROOT, `public/${ID}/shots`);
const PROJECT_DIR = path.join(ROOT, "src/projects", ID);

const load = (file) => import(pathToFileURL(path.join(APP, file)).href);

/** Той самий набір, що «Тестовий режим» → «Звичайна», але в звичайному режимі (без позначки). */
async function seedDemo(raw) {
  const { DEMO_STEPS } = await load("src/main/services/seed/demo.ts");
  const { DEMO_MONEY_STEPS } = await load(
    "src/main/services/seed/demo-money.ts",
  );
  const { mockPng } = await load("src/main/services/seed/png.ts");
  const { PALETTE } = await load("src/shared/colors.ts");
  const { MAX } = await load("src/shared/domain/limits.ts");

  const rpc = async (method, arg) => {
    const result = await raw(method, arg);
    if (!result.ok) {
      console.log(`  ! ${method}: ${result.error}`);
      return null;
    }
    return result.data;
  };
  const api = new Proxy(
    {},
    {
      get: (_, space) =>
        new Proxy(
          {},
          { get: (__, name) => (arg) => rpc(`${space}.${name}`, arg) },
        ),
    },
  );
  const pool = {};
  const day = (days, hour = 12, minute = 0) => {
    const now = new Date();
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + days,
      hour,
      minute,
    ).getTime();
  };
  const context = {
    api,
    at: day,
    month: (offset) => {
      const now = new Date();
      const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    },
    palette: PALETTE,
    max: MAX,
    png: mockPng,
    put: (type, record) => record?.id && (pool[type] ??= []).push(record.id),
    ids: (type) => pool[type] ?? [],
    add: (promise) => promise,
    scale: { kind: "states", list: 14, side: 8, nested: 6 },
    workDir: "",
  };
  for (const step of [...DEMO_STEPS, ...DEMO_MONEY_STEPS]) {
    try {
      await step.run(context);
    } catch (error) {
      console.log(`  ! ${step.label}: ${error.message}`);
    }
  }
  return { pool, rpc };
}

async function openVault() {
  const userData = fs.mkdtempSync(path.join(tmpdir(), "vault-video-"));
  // Жодних ключів і токенів із середовища: застосунок не повинен підхопити нічого особистого.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !/TOKEN|KEY|SECRET|PASSWORD/i.test(name),
    ),
  );
  const app = await electron.launch({
    executablePath: path.join(APP, "node_modules/electron/dist/electron.exe"),
    args: [
      APP,
      `--user-data-dir=${userData}`,
      `--force-device-scale-factor=${DPR}`,
    ],
    env: {
      ...env,
      NODE_ENV: "production",
      VAULT_NO_NOTIFY: "1",
      VAULT_FAKE_LINK_META: "1",
    },
  });
  const win = await app.firstWindow();
  await win.waitForLoadState("domcontentloaded");
  const cdp = await win.context().newCDPSession(win);
  const resize = (height = HEIGHT) =>
    cdp.send("Emulation.setDeviceMetricsOverride", {
      width: WIDTH,
      height,
      deviceScaleFactor: DPR,
      mobile: false,
    });
  const raw = (method, arg) =>
    win.evaluate(([m, a]) => window.vault.rpc(m, a), [method, arg]);

  // Вільні скорочення й порт: поруч зазвичай працює встановлений Vault.
  await raw("settings.update", {
    quickAddShortcut: "CommandOrControl+Alt+Shift+F8",
    capturePort: 47800 + Math.floor(Math.random() * 100),
  });
  await raw("settings.update", { theme: "dark" });
  const { pool, rpc } = await seedDemo(raw);
  await resize();

  const go = async (route, wait = 1400) => {
    await win.evaluate((hash) => (window.location.hash = `#${hash}`), route);
    await win.waitForTimeout(wait);
  };
  const close = async () => {
    await app.close();
    fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5 });
  };
  return { app, win, go, resize, close, pool, rpc };
}

/** Додаткові демо-записи: з одним записом на розділ екрани виглядають порожніми. */
async function enrich({ rpc }) {
  const day = (days, hour = 12) => {
    const now = new Date();
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + days,
      hour,
    ).getTime();
  };
  const each = async (method, list) => {
    for (const item of list) await rpc(method, item);
  };
  await each("ideas.create", [
    { title: "CLI для генерації компонентів", status: "thinking", impact: 2 },
    { title: "Темна тема для лендингу клієнта", impact: 1 },
    { title: "Шаблон README для pet-проєктів" },
  ]);
  const [board] = (await rpc("boards.list")) ?? [];
  if (board) {
    const columns = (await rpc("boards.details", board.id))?.columns ?? [];
    const titles = [
      ["Підключити кеш у KV", "Описати метаполя колекцій", "Тести для loader"],
      ["Прев’ю колекції на клієнті", "Скелетони завантаження"],
      ["Макет сторінки налаштувань", "Webhook на оновлення товарів"],
      ["Ініціалізувати репозиторій", "Налаштувати CI"],
    ];
    const priority = ["medium", "high", "low", "medium"];
    for (const [i, column] of columns.entries())
      for (const title of titles[i] ?? [])
        await rpc("cards.create", {
          boardId: board.id,
          columnId: column.id,
          title,
          priority: priority[i],
          ...(i < 2 ? { dueAt: day(3 + i, 18) } : {}),
        });
  }
  await each("snippets.create", [
    {
      title: "useDebounce",
      language: "typescript",
      code: "export function useDebounce<T>(value: T, ms = 300): T {\n  const [v, set] = useState(value)\n  useEffect(() => {\n    const id = setTimeout(set, ms, value)\n    return () => clearTimeout(id)\n  }, [value, ms])\n  return v\n}",
    },
    {
      title: "SQLite: повнотекстовий пошук",
      language: "sql",
      code: "CREATE VIRTUAL TABLE notes_fts\nUSING fts5(title, body);\n\nSELECT * FROM notes_fts\nWHERE notes_fts MATCH ?;",
    },
  ]);
  await each("claude.create", [
    {
      kind: "prompt",
      title: "Пояснити помилку збірки",
      content: "Знайди причину і запропонуй мінімальну правку.",
      works: true,
    },
    {
      kind: "prompt",
      title: "Тести для хука",
      content: "Напиши unit-тести на граничні випадки.",
      works: true,
    },
    {
      kind: "prompt",
      title: "Повідомлення коміту",
      content: "Conventional Commits, один рядок.",
      works: true,
    },
  ]);
  await each("fixes.create", [
    {
      title: "Vite не бачить аліас @shared",
      errorText: "Failed to resolve import",
      solution: "Додати alias у electron.vite.config.",
      context: "Electron",
    },
    {
      title: "React: дві копії на Windows",
      errorText: "Invalid hook call",
      solution: "Збирати лише через npm-скрипти.",
      context: "React",
    },
    {
      title: "CSP блокує зображення",
      errorText: "Refused to load the image",
      solution: "Дозволити власний протокол у img-src.",
      context: "Electron",
    },
  ]);
  await each("libraries.create", [
    {
      name: "zod",
      purpose: "Перевірка даних на межах",
      installCmd: "npm i zod",
      status: "used",
    },
    {
      name: "drizzle-orm",
      purpose: "Типізовані запити до SQLite",
      installCmd: "npm i drizzle-orm",
      status: "used",
    },
  ]);
  await each(
    "claude.create",
    [
      "План рефакторингу модуля",
      "Знайти витік пам’яті",
      "Переклад інтерфейсу",
      "Опис pull request",
      "SQL із простих слів",
      "Перевірка доступності",
      "Назви для змінних",
      "Чекліст перед релізом",
    ].map((title) => ({ kind: "prompt", title, content: title, works: true })),
  );
  await each(
    "fixes.create",
    [
      ["Порт уже зайнятий", "EADDRINUSE", "Node.js"],
      ["Тести падають лише в CI", "Timeout of 5000ms", "Vitest"],
      [
        "Білий екран після збірки",
        "Not allowed to load local resource",
        "Electron",
      ],
      ["Git не бачить перейменування", "case-only rename", "Git"],
      ["Шрифт не вантажиться", "Failed to decode downloaded font", "CSS"],
      ["Міграція видалила дані", "FOREIGN KEY cascade", "SQLite"],
      ["Типи не оновлюються", "Cannot find module", "TypeScript"],
      ["Гідрація не збігається", "Hydration failed", "React"],
    ].map(([title, errorText, context]) => ({
      title,
      errorText,
      context,
      solution: "Записано рішення, щоб удруге не шукати.",
    })),
  );
  await each(
    "snippets.create",
    [
      [
        "Групування масиву",
        "typescript",
        "Object.groupBy(items, (item) => item.type)",
      ],
      [
        "Скинути гілку до remote",
        "bash",
        "git fetch origin\ngit reset --hard origin/main",
      ],
      [
        "Обрізати рядки",
        "css",
        ".clamp {\n  display: -webkit-box;\n  -webkit-line-clamp: 3;\n}",
      ],
    ].map(([title, language, code]) => ({ title, language, code })),
  );
  const month = new Date().getMonth();
  const sums = [
    21000, 26500, 24000, 31000, 28500, 36000, 33000, 41000, 38500, 44000, 47500,
  ];
  for (let i = 0; i < month; i++)
    await rpc("finance.createIncome", {
      title: "Проєкти",
      amount: sums[i % sums.length],
      kind: "side",
      at: new Date(new Date().getFullYear(), i, 12).getTime(),
    });
  await each("events.create", [
    { title: "Демо клієнту", startAt: day(2, 15) },
    { title: "Реліз beta", startAt: day(6, 12) },
    { title: "Співбесіда", startAt: day(9, 11) },
    { title: "Рев’ю плану", startAt: day(13, 10) },
    { title: "Оплата домену", startAt: day(-3, 12) },
  ]);
}

/** Дати й числа англійською: застосунок форматує їх локаллю «uk». */
function englishLocale() {
  const swap = (locale) =>
    locale === undefined || /^uk/.test(String(locale)) ? "en-GB" : locale;
  for (const name of [
    "DateTimeFormat",
    "NumberFormat",
    "RelativeTimeFormat",
    "PluralRules",
  ]) {
    const Original = Intl[name];
    const Patched = function (locale, options) {
      return new Original(swap(locale), options);
    };
    Patched.prototype = Original.prototype;
    Patched.supportedLocalesOf = Original.supportedLocalesOf;
    Intl[name] = Patched;
  }
  for (const [type, method] of [
    [Date, "toLocaleDateString"],
    [Date, "toLocaleTimeString"],
    [Date, "toLocaleString"],
    [Number, "toLocaleString"],
  ]) {
    const original = type.prototype[method];
    type.prototype[method] = function (locale, options) {
      return original.call(this, swap(locale), options);
    };
  }
}

/** Підміняє тексти на сторінці за словником; повертає те, що лишилося неперекладеним. */
function translatePage({ exact, patterns }) {
  const cyrillic = /[\u0400-\u04FF]/;
  const rules = patterns.map(([from, to]) => [new RegExp(from, "g"), to]);
  const left = new Set();
  const translate = (value) => {
    const key = value.replace(/\s+/g, " ").trim();
    if (!cyrillic.test(key)) return null;
    let result = exact[key];
    if (result === undefined) {
      result = key;
      for (const [from, to] of rules) result = result.replace(from, to);
    }
    if (cyrillic.test(result)) left.add(key);
    const lead = /^\s/.test(value) ? " " : "";
    const tail = /\s$/.test(value) ? " " : "";
    return lead + result + tail;
  };
  for (const element of document.querySelectorAll("body *")) {
    const texts = [...element.childNodes].filter((node) => node.nodeType === 3);
    if (!texts.length) continue;
    // React ділить фразу на кілька вузлів («Готово », «0», « з », «1»): перекладаємо цілою.
    const whole = [...element.childNodes].every((node) => node.nodeType !== 1);
    for (const group of whole ? [texts] : texts.map((node) => [node])) {
      const result = translate(group.map((node) => node.nodeValue).join(""));
      if (result === null) continue;
      group[0].nodeValue = result;
      for (const node of group.slice(1)) node.nodeValue = "";
    }
  }
  for (const input of document.querySelectorAll("[placeholder]")) {
    const result = translate(input.getAttribute("placeholder"));
    if (result !== null) input.setAttribute("placeholder", result);
  }
  return [...left];
}

/** CSS-прямокутник елемента (для наїздів і кліків) або нічого. */
async function box(handle, name) {
  const rect = handle ? await handle.boundingBox() : null;
  if (!rect) console.log(`  ! елемент «${name}» не знайдено`);
  return rect
    ? {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      }
    : null;
}

async function capture() {
  const vault = await openVault();
  const { win, go } = vault;
  await enrich(vault);
  fs.rmSync(SHOTS_DIR, { recursive: true, force: true });
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  fs.mkdirSync(PROJECT_DIR, { recursive: true });
  const shots = {};
  const dictionary = EN
    ? JSON.parse(
        fs.readFileSync(path.join(import.meta.dirname, "en.json"), "utf8"),
      )
    : null;
  const untranslated = new Set();
  if (EN) {
    await win.addInitScript(englishLocale);
    await win.reload();
    await win.waitForTimeout(1500);
  }

  const snap = async (name, spots = {}) => {
    // Курсор осторонь: щоб у кадрі не було підсвічувань від наведення.
    await win.mouse.move(WIDTH - 2, HEIGHT - 2);
    await win.waitForTimeout(500);
    const handles = {};
    for (const [key, locator] of Object.entries(spots))
      handles[key] = await locator
        .first()
        .elementHandle({ timeout: 3000 })
        .catch(() => null);
    if (EN) {
      for (const text of await win.evaluate(translatePage, dictionary))
        untranslated.add(text);
      await win.waitForTimeout(300);
    }
    const hotspots = {};
    for (const [key, handle] of Object.entries(handles)) {
      const rect = await box(handle, `${name}.${key}`);
      if (rect) hotspots[key] = rect;
    }
    const file = path.join(SHOTS_DIR, `${name}.jpeg`);
    await win.screenshot({
      path: file,
      type: "jpeg",
      quality: 92,
      scale: "device",
    });
    const bytes = fs.readFileSync(file);
    let at = 2;
    while (bytes[at + 1] !== 0xc0 && bytes[at + 1] !== 0xc2)
      at += 2 + bytes.readUInt16BE(at + 2);
    const pixels = bytes.readUInt16BE(at + 7);
    shots[name] = {
      file: `${ID}/shots/${name}.jpeg`,
      width: WIDTH,
      height: HEIGHT,
      dpr: pixels / WIDTH,
      hotspots,
    };
    console.log(`✓ ${name}  ${pixels}px  ${Object.keys(hotspots).join(", ")}`);
    // Після підміни текстів сторінку треба намалювати наново.
    if (EN) {
      await win.reload();
      await win.waitForTimeout(1200);
    }
  };

  const card = (text) =>
    win.locator('[data-slot="card"]').filter({ hasText: text });

  await go("/");
  // Підказка «Уперше тут?» — не для ролика.
  await win
    .getByRole("button", { name: /Закрити|Приховати|Сховати/ })
    .first()
    .click({ timeout: 3000 })
    .catch(() => {});
  await win.waitForTimeout(600);
  await snap("home", {
    tasks: card("прострочен"),
    events: card("Найближчі"),
    search: win.getByText("Знайти всюди"),
  });

  // Пошук по всьому: справжні результати палітри.
  await win.keyboard.press("Control+K");
  await win.waitForTimeout(600);
  await win.keyboard.type("electron", { delay: 60 });
  await win.waitForTimeout(1200);
  const results = await win.locator("[cmdk-group]").evaluateAll((groups) =>
    groups.map((group) => ({
      group: group.querySelector("[cmdk-group-heading]")?.textContent,
      items: [...group.querySelectorAll("[cmdk-item]")].map(
        (item) => item.innerText.split(String.fromCharCode(10))[0],
      ),
    })),
  );
  await snap("search", { palette: win.getByRole("dialog") });
  await win.keyboard.press("Escape");

  const [board] = (await vault.rpc("boards.list")) ?? [];
  await go(`/boards/${board.id}`);
  const urgent = win.getByText("Переглянути запити GraphQL");
  await snap("board", { urgent });
  await urgent.click();
  await win.waitForTimeout(1400);
  const pane = win.locator(
    '[data-slot="sheet-content"], [data-slot="dialog-content"], [data-slot="detail-pane"], [role="dialog"]',
  );
  await snap("card", { pane });
  await win.keyboard.press("Escape");

  await go("/snippets");
  await snap("snippets");
  await go("/claude");
  await snap("claude");
  await go("/fixes");
  await snap("fixes");

  await go("/finance", 2200);
  await snap("finance", {
    received: card("Отримано"),
    profit: card("Прибуток"),
    chart: card("Доходи й витрати за рік"),
  });

  await go("/calendar");
  await snap("calendar");

  await vault.rpc("settings.update", { theme: "light" });
  await go("/", 2000);
  await snap("home-light", { tasks: card("прострочен") });

  fs.writeFileSync(
    path.join(PROJECT_DIR, "shots.json"),
    JSON.stringify(shots, null, 2) + "\n",
  );
  console.log("Результати пошуку:", JSON.stringify(results));
  if (EN)
    console.log(
      `Без перекладу (${untranslated.size}):`,
      JSON.stringify([...untranslated]),
    );
  await vault.close();
}

const EXPLORE_ROUTES = [
  "/",
  "/boards",
  "/calendar",
  "/ideas",
  "/notes",
  "/snippets",
  "/components",
  "/claude",
  "/fixes",
  "/libraries",
  "/bookmarks",
  "/knowledge",
  "/finance",
  "/finance/expenses",
  "/finance/plans",
  "/finance/debts",
  "/clients",
  "/freelance",
  "/jobs",
  "/jobs/stats",
  "/english",
  "/checklists",
  "/review",
  "/designs",
];

if (explore) {
  fs.mkdirSync(explore, { recursive: true });
  const vault = await openVault();
  for (const route of EXPLORE_ROUTES) {
    await vault.go(route);
    const name = route.replace(/\W+/g, "_").replace(/^_|_$/g, "") || "home";
    await vault.win.screenshot({ path: path.join(explore, `${name}.png`) });
    console.log("shot", name);
  }
  await vault.close();
} else {
  await capture();
}
