# «для тебя:» — цветочный сад и Telegram-бот

## Что здесь есть

- `garden/` — пять живых WebGL-сцен: подсолнух, лотос, лаванда, тюльпаны и хаб.
- `index.html` — роза, с которой всё началось.
- `garden-src/` — исходники сцен и сборщик HTML (`node garden-src/build.mjs`).
- `telegram-bot/` — готовый Telegram-бот: кнопки с цветами, команды и медиа.
- `webapp/` — Telegram WebApp SDK и общий скрипт мини-приложения.

## Запуск бота

Нужен Node.js 20+.

```bash
cd telegram-bot
cp .env.example .env
# открой .env и вставь TELEGRAM_BOT_TOKEN от @BotFather
node bot.mjs
```

Проверить медиа без запуска: `node bot.mjs --check`.

Подробная инструкция — в `telegram-bot/README.md`.

## Telegram Mini App

1. Опубликуй репозиторий на HTTPS. Для GitHub Pages:
   - репозиторий должен быть публичным;
   - Settings → Pages → Source: Deploy from a branch, branch `main`, folder `/(root)`;
   - сайт появится по адресу `https://<username>.github.io/<repo>/`.
2. В `telegram-bot/.env` (или переменных хостинга бота) укажи:

   ```
   PUBLIC_BASE_URL=https://<username>.github.io/<repo>
   ```

3. Перезапусти `node telegram-bot/bot.mjs`.

После этого внизу личного чата появится кнопка «Сад», команда `/app` покажет
кнопки-приложения, а под анимациями появится кнопка «↗ Открыть интерактив».
Внутри цветка встроенная кнопка «Назад» возвращает в общий сад.

## Важно

- `telegram-bot/.env` не входит в архив — вставь свой токен на месте.
- Бот работает через long polling, ему нужен постоянно запущенный Node-процесс
  (VPS, Render, Railway, Fly.io или другой хостинг).
- GitHub Pages подходит только для интерактивных HTML-сцен, но не для запуска бота.
