import type { Story } from "../../engine/types";

// Сценарій ролика: що показати й якими словами. Вигляд і рух задає шаблон (src/engine/templates).
// Назви знімків і елементів — із capture.json. Довжини — у кадрах (30 кадрів = 1 с).
export const STORY: Story = {
  wall: [
    { shot: "home" },
    { shot: "collection" },
    { shot: "product", offsetY: 150 },
    { shot: "home", offsetY: 1140 },
    { shot: "compare", offsetY: 200 },
    { shot: "product-blue", offsetY: 150 },
    { shot: "home", offsetY: 1760 },
    { shot: "search" },
    { shot: "home", offsetY: 2770 },
    { shot: "collection-filtered", offsetY: 560 },
    { shot: "product", offsetY: 1150 },
    { shot: "showroom", offsetY: 100 },
  ],
  scenes: [
    {
      kind: "intro",
      durationInFrames: 105,
      subtitle: "Інтернет-магазин техніки Apple",
      chips: ["Shopify Hydrogen", "React Router 7", "Tailwind CSS 4"],
    },
    {
      kind: "tour",
      index: "01",
      title: "Головна",
      text: "Банери, знижки й добірки керуються з адмінки Shopify",
      tab: "Ionov Store — техніка Apple",
      beats: [
        { shot: "home", durationInFrames: 60 },
        {
          shot: "home",
          durationInFrames: 112,
          scrollTo: "bento",
          callout: {
            target: "bento",
            title: "Каталог із Shopify",
            text: "Категорії, ціни й кількість товарів — із колекцій магазину",
          },
        },
        {
          shot: "home",
          durationInFrames: 117,
          scrollTo: "countdown",
          zoom: "countdown",
          callout: {
            target: "countdown",
            title: "Таймер акції",
            text: "Рахує до кінця тижня за київським часом",
          },
        },
        {
          shot: "home",
          durationInFrames: 40,
          scrollTo: "hero",
          click: "search",
        },
        {
          shot: "search",
          durationInFrames: 112,
          callout: {
            target: "suggest",
            title: "Пошук із підказками",
            text: "Товари з фото й цінами ще під час набору",
          },
        },
      ],
    },
    {
      kind: "tour",
      index: "02",
      title: "Каталог",
      text: "Фільтри, порівняння й обране без перезавантаження сторінки",
      tab: "iPhone — Ionov Store",
      beats: [
        {
          shot: "collection",
          durationInFrames: 55,
          scrollTo: "count",
          click: "filter",
        },
        {
          shot: "collection-filtered",
          durationInFrames: 107,
          scrollTo: "count",
          callout: {
            target: "count",
            title: "11 моделей із 21",
            text: "Фільтр за пам'яттю спрацював миттєво",
          },
        },
        {
          shot: "collection-compare",
          durationInFrames: 112,
          scrollTo: "count",
          callout: {
            target: "compareA",
            title: "Порівняння й обране",
            text: "Терези й серце на кожній картці",
          },
          click: "compareLink",
        },
        { shot: "compare", durationInFrames: 80, scrollTo: "table" },
      ],
    },
    {
      kind: "tour",
      index: "03",
      title: "Товар",
      text: "Варіанти, характеристики, розстрочка й кошик-шторка",
      tab: "iPhone 17 Pro — Ionov Store",
      beats: [
        { shot: "product", durationInFrames: 55, click: "swatch" },
        {
          shot: "product-blue",
          durationInFrames: 97,
          callout: {
            target: "gallery",
            title: "Фото за варіантом",
            text: "Галерея й ціна змінюються разом із кольором",
          },
        },
        {
          shot: "product-blue",
          durationInFrames: 117,
          scrollTo: "specs",
          callout: {
            target: "specs",
            title: "Характеристики",
            text: "Таблиця збирається з метаполів Shopify",
          },
        },
        {
          shot: "product-blue",
          durationInFrames: 45,
          scrollTo: "gallery",
          click: "buy",
        },
        {
          shot: "product-blue",
          durationInFrames: 112,
          overlay: { shot: "cart", hotspot: "drawer", from: "right" },
          callout: {
            target: "drawer",
            title: "Кошик-шторка",
            text: "Товар у кошику за один клік, сторінка не перезавантажується",
          },
        },
      ],
    },
    {
      kind: "tour",
      index: "04",
      title: "Контент",
      text: "Шоурум із власною картою, блог і сторінки для покупців",
      tab: "Ionov Store — шоурум у Вінниці",
      beats: [
        {
          shot: "showroom",
          durationInFrames: 112,
          callout: {
            target: "showroom",
            title: "Шоурум і карта",
            text: "Карту намальовано для сайту — без вбудованого Google Maps",
          },
        },
        { shot: "blog", durationInFrames: 55 },
        { shot: "delivery", durationInFrames: 55 },
      ],
    },
    {
      kind: "phones",
      index: "05",
      title: "Адаптив",
      text: "Той самий магазин на телефоні: меню, фільтри й кошик у шторках",
      durationInFrames: 200,
      phones: [
        {
          beats: [
            { shot: "m-home", durationInFrames: 70, click: "burger" },
            {
              shot: "m-home",
              durationInFrames: 130,
              overlay: { shot: "m-menu", hotspot: "sheet", from: "left" },
            },
          ],
        },
        {
          beats: [
            {
              shot: "m-collection",
              durationInFrames: 85,
              scrollTo: "filters",
              click: "filters",
            },
            {
              shot: "m-collection",
              durationInFrames: 115,
              overlay: { shot: "m-filters", hotspot: "sheet", from: "bottom" },
            },
          ],
        },
        {
          beats: [
            {
              shot: "m-product",
              durationInFrames: 100,
              scrollTo: "buy",
              click: "buy",
            },
            {
              shot: "m-product",
              durationInFrames: 100,
              overlay: { shot: "m-cart", hotspot: "sheet", from: "right" },
            },
          ],
        },
      ],
    },
    {
      kind: "stats",
      index: "06",
      title: "У цифрах",
      durationInFrames: 140,
      stats: [
        { value: 1058, label: "автотестів" },
        { value: 100, label: "товарів у каталозі" },
        { text: "320–1920", label: "px без переповнень" },
      ],
      chips: [
        "Shopify Hydrogen",
        "React 19",
        "React Router 7",
        "TypeScript",
        "Tailwind CSS 4",
        "shadcn/ui",
        "Vitest",
        "Playwright",
      ],
    },
    {
      kind: "outro",
      durationInFrames: 85,
      text: "Headless-магазин на Shopify Hydrogen",
    },
  ],
};
