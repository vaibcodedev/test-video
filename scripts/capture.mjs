// Знімає сторінки сайту для відео: node scripts/capture.mjs <project>
// Читає src/projects/<project>/capture.json, кладе знімки в public/<project>/shots
// і записує розміри та координати елементів у src/projects/<project>/shots.json.
import fs from "node:fs";
import path from "node:path";

import { launch, ROOT } from "./lib/common.mjs";

const project = process.argv[2];
if (!project) {
  console.error("Вкажіть проєкт: node scripts/capture.mjs <project>");
  process.exit(1);
}

const projectDir = path.join(ROOT, "src", "projects", project);
const config = JSON.parse(
  fs.readFileSync(path.join(projectDir, "capture.json"), "utf8"),
);
const shotsDir = path.join(ROOT, "public", project, "shots");
fs.mkdirSync(shotsDir, { recursive: true });

const HIDE_SCROLLBAR =
  "html{scrollbar-width:none!important}html::-webkit-scrollbar{display:none!important}";

async function settle(page) {
  await page
    .waitForLoadState("networkidle", { timeout: 20000 })
    .catch(() => {});
  await page.evaluate(async () => {
    await document.fonts.ready;
    const inView = (img) => {
      const r = img.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    };
    for (
      let i = 0;
      i < 60 &&
      [...document.images].some((img) => !img.complete && inView(img));
      i++
    ) {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  });
  await page.waitForTimeout(500);
}

async function runAction(page, action) {
  if (action.click) await page.locator(action.click).first().click();
  if (action.fill)
    await page
      .locator(action.fill[0])
      .first()
      .pressSequentially(action.fill[1], { delay: 40 });
  if (action.scrollIntoView)
    await page
      .locator(action.scrollIntoView)
      .first()
      .evaluate((el) => {
        scrollTo({
          top: el.getBoundingClientRect().top + scrollY - 140,
          behavior: "instant",
        });
      });
  if (action.waitFor)
    await page
      .locator(action.waitFor)
      .first()
      .waitFor({ state: "visible", timeout: 20000 });
  if (action.scrollTo !== undefined)
    await page.evaluate(
      (y) => scrollTo({ top: y, behavior: "instant" }),
      action.scrollTo,
    );
  if (action.wait) await page.waitForTimeout(action.wait);
}

const browser = await launch();
const pages = new Map();
const meta = {};

for (const shot of config.shots) {
  const device = config.devices[shot.device];
  if (!device)
    throw new Error(`${shot.name}: невідомий пристрій ${shot.device}`);

  let page = pages.get(shot.device);
  if (!page) {
    const context = await browser.newContext({
      viewport: { width: device.width, height: device.height },
      deviceScaleFactor: device.dpr,
      isMobile: Boolean(device.mobile),
      hasTouch: Boolean(device.mobile),
      colorScheme: config.colorScheme ?? "light",
      locale: config.locale ?? "en-US",
      bypassCSP: true,
    });
    page = await context.newPage();
    pages.set(shot.device, page);
  }

  // fullPage: вікно лишається звичайної висоти (100vh-блоки не розтягуються), а знімок бере всю сторінку.
  let height = shot.fullPage ? device.height : (shot.height ?? device.height);
  await page.setViewportSize({ width: device.width, height });
  if (shot.url)
    await page.goto(config.baseUrl + shot.url, {
      waitUntil: "domcontentloaded",
      timeout: 120000,
    });
  if (config.hideScrollbar)
    await page.addStyleTag({ content: HIDE_SCROLLBAR }).catch(() => {});
  await settle(page);
  for (const action of shot.actions ?? []) await runAction(page, action);
  if (config.hideScrollbar)
    await page.addStyleTag({ content: HIDE_SCROLLBAR }).catch(() => {});
  await settle(page);
  if (shot.fullPage) {
    // Прокрутка до низу й назад підвантажує «ліниві» картинки та блоки, що з'являються під час скролу.
    height = await page.evaluate(async (max) => {
      const full = () => document.documentElement.scrollHeight;
      for (let y = 0; y < Math.min(full(), max); y += innerHeight) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
      scrollTo({ top: 0, behavior: "instant" });
      return Math.max(innerHeight, Math.min(full(), max));
    }, shot.maxHeight ?? 6000);
    await page.waitForTimeout(400);
  }

  const hotspots = {};
  for (const [name, selector] of Object.entries({
    ...config.hotspots?.[shot.device],
    ...shot.hotspots,
  })) {
    const box = await page
      .locator(selector)
      .first()
      .evaluate((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: r.left + scrollX,
          y: r.top + scrollY,
          w: r.width,
          h: r.height,
        };
      })
      .catch(() => null);
    if (box && box.w > 0)
      hotspots[name] = Object.fromEntries(
        Object.entries(box).map(([k, v]) => [k, Math.round(v * 10) / 10]),
      );
    else
      console.warn(
        `  ! ${shot.name}: елемент «${name}» не знайдено (${selector})`,
      );
  }

  const file = `${shot.name}.jpeg`;
  await page.screenshot({
    path: path.join(shotsDir, file),
    type: "jpeg",
    quality: shot.quality ?? 90,
    ...(shot.fullPage
      ? {
          fullPage: true,
          clip: { x: 0, y: 0, width: device.width, height },
        }
      : {}),
  });
  meta[shot.name] = {
    file: `${project}/shots/${file}`,
    width: device.width,
    height,
    dpr: device.dpr,
    hotspots,
  };
  console.log(
    `✓ ${shot.name}  ${device.width}×${height} @${device.dpr}x  ${Object.keys(hotspots).join(", ")}`,
  );
}

await browser.close();
fs.writeFileSync(
  path.join(projectDir, "shots.json"),
  JSON.stringify(meta, null, 2) + "\n",
);
console.log(
  `Готово: ${Object.keys(meta).length} знімків → public/${project}/shots, координати → src/projects/${project}/shots.json`,
);
