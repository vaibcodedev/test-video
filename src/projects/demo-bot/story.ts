import type { Story } from "../../engine/types";

// Вигаданий приклад для шаблону «Сигнал»: магазину, замовлень і цифр насправді немає.
export const STORY: Story = {
  wall: [],
  scenes: [
    {
      kind: "intro",
      durationInFrames: 105,
      subtitle: "Демо: Telegram-бот для статусу замовлення й самовивозу",
      chips: ["Telegram Bot API", "Webhook", "Інтеграція з CRM"],
    },
    {
      kind: "chat",
      index: "01",
      title: "Діалог замість дзвінка",
      text: "Клієнт дізнається статус і записується на самовивіз за пів хвилини",
      durationInFrames: 390,
      peer: "Orderbot · демо",
      messages: [
        { from: "user", text: "Привіт! Де моє замовлення?" },
        { from: "bot", text: "Вітаю! Напишіть номер замовлення — перевірю." },
        { from: "user", text: "№ 1024" },
        {
          from: "bot",
          text: "Замовлення № 1024 зібране й чекає в магазині. Як заберете?",
          buttons: ["Самовивіз", "Доставка"],
        },
        { from: "user", text: "Самовивіз" },
        {
          from: "bot",
          text: "Коли вам зручно?",
          buttons: ["Сьогодні 18:00", "Завтра 12:00"],
        },
        { from: "user", text: "Сьогодні 18:00" },
        {
          from: "bot",
          text: "Готово! Чекаємо сьогодні о 18:00. Код видачі: 4821",
        },
      ],
    },
    {
      kind: "flow",
      index: "02",
      title: "Як це працює",
      text: "Шлях одного повідомлення — від клієнта до відповіді",
      durationInFrames: 300,
      steps: [
        { title: "Telegram", text: "Клієнт пише боту або тисне кнопку" },
        { title: "Webhook", text: "Telegram одразу передає подію серверу" },
        { title: "Бекенд", text: "Розпізнає запит і перевіряє клієнта" },
        { title: "CRM магазину", text: "Віддає статус і вільні години видачі" },
        { title: "Відповідь", text: "Бот надсилає результат за секунду" },
      ],
    },
    {
      kind: "features",
      index: "03",
      title: "Що вміє бот",
      durationInFrames: 300,
      items: [
        {
          title: "Статус за секунду",
          text: "Дані замовлення — напряму з CRM магазину",
        },
        {
          title: "Запис на самовивіз",
          text: "Клієнт сам обирає день і годину",
        },
        {
          title: "Нагадування",
          text: "Бот пише за годину до візиту",
        },
        {
          title: "Передача менеджеру",
          text: "Складні питання одразу йдуть людині",
        },
      ],
    },
    {
      kind: "stats",
      index: "04",
      title: "Демо-цифри",
      durationInFrames: 165,
      stats: [
        { label: "діалогів на день", value: 500 },
        { label: "секунди на відповідь", value: 2 },
        { label: "запитів без менеджера", text: "80%" },
      ],
      chips: ["Telegram Bot API", "Node.js", "Webhook", "CRM API"],
    },
    {
      kind: "outro",
      durationInFrames: 120,
      text: "Демо-бот замовлень · вигаданий приклад",
    },
  ],
};
