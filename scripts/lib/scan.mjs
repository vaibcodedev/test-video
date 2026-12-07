// Оглядає сайт перед зйомкою: назва, опис, кольори, сторінки з головного меню й заголовки розділів.
import { launch } from "./common.mjs";

const MAX_PAGES = 4;
const MAX_HEADINGS = 3;
// Сторінки, де без входу чи товарів у кошику нема чого показувати.
const SKIP_PATH =
  /\/(cart|checkout|login|signin|sign-in|signup|sign-up|register|account|auth|logout|search|wishlist)(\/|$)/i;

async function open(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page
    .waitForLoadState("networkidle", { timeout: 15000 })
    .catch(() => {});
  await page.waitForTimeout(600);
}

function readPage({ maxHeadings }) {
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const meta = (selector) =>
    clean(document.querySelector(selector)?.getAttribute("content"));
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return (
      r.width > 4 &&
      r.height > 4 &&
      style.visibility !== "hidden" &&
      style.display !== "none" &&
      Number(style.opacity) > 0.05
    );
  };

  const headings = [];
  for (const el of document.querySelectorAll("h1, h2")) {
    if (headings.length >= maxHeadings) break;
    const text = clean(el.textContent);
    if (!text || text.length > 70 || !visible(el)) continue;
    if (
      el.closest(
        "header, nav, footer, dialog, [role=dialog], [aria-hidden=true]",
      )
    )
      continue;
    if (headings.some((item) => item.text === text)) continue;
    const tag = el.tagName.toLowerCase();
    // id — найнадійніший селектор; без нього шукаємо заголовок за текстом (так його легко впізнати в capture.json).
    const selector =
      el.id && document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1
        ? `#${CSS.escape(el.id)}`
        : `${tag}:has-text(${JSON.stringify(text)})`;
    headings.push({ text, selector });
  }

  return {
    title: clean(document.title),
    siteName: meta('meta[property="og:site_name"]'),
    description:
      meta('meta[name="description"]') ||
      meta('meta[property="og:description"]'),
    lang: document.documentElement.lang || "",
    hasHeader: !!document.querySelector("header"),
    headings,
  };
}

function readLook() {
  const parse = (value) => {
    const m = /rgba?\(([^)]+)\)/.exec(value ?? "");
    if (!m) return null;
    const [r, g, b, a = "1"] = m[1].split(/[\s,/]+/).filter(Boolean);
    return { r: +r, g: +g, b: +b, a: parseFloat(a) };
  };
  const hex = ({ r, g, b }) =>
    "#" +
    [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const saturated = ({ r, g, b }) => {
    const max = Math.max(r, g, b) / 255;
    const min = Math.min(r, g, b) / 255;
    const l = (max + min) / 2;
    const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
    return s > 0.4 && l > 0.2 && l < 0.8;
  };

  let background = null;
  for (const el of [document.body, document.documentElement]) {
    const color = parse(getComputedStyle(el).backgroundColor);
    if (color && color.a > 0.5) {
      background = color;
      break;
    }
  }
  const text = parse(getComputedStyle(document.body).color);

  const votes = new Map();
  const vote = (color, weight) => {
    if (!color || color.a < 0.6 || !saturated(color)) return;
    const key = hex(color);
    votes.set(key, (votes.get(key) ?? 0) + weight);
  };
  for (const el of document.querySelectorAll(
    'button, a, [role="button"], input[type="submit"]',
  )) {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const style = getComputedStyle(el);
    // Залитий фон кнопки важить більше за колір тексту посилання.
    vote(parse(style.backgroundColor), 3);
    vote(parse(style.color), 1);
  }
  const accent = [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  return {
    background: background ? hex(background) : "#ffffff",
    text: text ? hex(text) : "#111111",
    accent: accent ?? null,
  };
}

function readNav({ max, skip }) {
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const skipPath = new RegExp(skip, "i");
  const here = location.pathname.replace(/\/+$/, "") || "/";
  const found = [];
  for (const selector of [
    "header nav a[href]",
    "nav a[href]",
    "header a[href]",
  ]) {
    for (const link of document.querySelectorAll(selector)) {
      if (found.length >= max) break;
      const r = link.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      let url;
      try {
        url = new URL(link.href);
      } catch {
        continue;
      }
      if (url.origin !== location.origin) continue;
      const pathname = url.pathname.replace(/\/+$/, "") || "/";
      if (
        pathname === here ||
        pathname === "/" ||
        skipPath.test(pathname + "/")
      )
        continue;
      if (/\.(pdf|zip|png|jpe?g|svg|webp)$/i.test(pathname)) continue;
      if (found.some((item) => item.path === pathname)) continue;
      found.push({
        path: pathname,
        label: clean(link.textContent).slice(0, 40),
      });
    }
  }
  return found;
}

/** Повертає все, що потрібно для capture.json, theme.ts і сценарію. */
export async function scanSite(startUrl) {
  const start = new URL(startUrl);
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      bypassCSP: true,
    });
    const page = await context.newPage();
    await open(page, start.href);

    const home = await page.evaluate(readPage, { maxHeadings: MAX_HEADINGS });
    const look = await page.evaluate(readLook);
    const nav = await page.evaluate(readNav, {
      max: MAX_PAGES,
      skip: SKIP_PATH.source,
    });

    const pages = [{ path: start.pathname + start.search, label: "", ...home }];
    for (const link of nav) {
      try {
        await open(page, start.origin + link.path);
        const info = await page.evaluate(readPage, {
          maxHeadings: MAX_HEADINGS,
        });
        pages.push({ ...link, ...info });
      } catch (error) {
        console.warn(`  ! сторінку ${link.path} пропущено: ${error.message}`);
      }
    }
    return { origin: start.origin, host: start.host, look, pages };
  } finally {
    await browser.close();
  }
}
