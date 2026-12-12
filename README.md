# Orange Flex Promocode

Astro генерирует восемь HTML-страниц и четыре перевода страницы 404 в `dist/`. Cloudflare Workers Static Assets хранит сборку. Worker выбирает язык, обрабатывает редиректы и отдаёт готовый HTML. Изображения, шрифты, CSS, robots.txt и sitemap.xml обслуживаются напрямую. Node.js нужен для разработки и сборки.

## Разработка и проверка

Используются Node.js 24 и pnpm 11.9.0. Версия pnpm закреплена в package.json.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm build
pnpm test
pnpm deploy:check
```

- `pnpm dev` запускает Astro для работы над вёрсткой. В этом режиме польские ссылки ведут напрямую на адреса без префикса, выбор по cookie и языку браузера отключён.
- `pnpm preview` запускает Wrangler на уже собранном `dist/`. Для проверки изменений в страницах повтори `pnpm build` перед просмотром.
- `pnpm test` проверяет Worker и файлы из `dist/` без HTTP-сервера. Для проверки запущенного Wrangler или опубликованного сайта укажи адрес, например `TEST_URL=http://127.0.0.1:8787 pnpm test`.
- `pnpm deploy:check` проверяет упаковку Worker и статики без публикации.

## Настройка Cloudflare Workers Builds

В разделе **Workers & Pages → Create application → GitHub** выбери [nlevitski/orangeflexpromocode-astro](https://github.com/nlevitski/orangeflexpromocode-astro).

| Поле | Значение |
| --- | --- |
| Worker name | `orangeflexpromocode-astro` |
| Production branch | `main` |
| Root directory | Корень репозитория |
| Build command | `pnpm build` |
| Deploy command | `pnpm exec wrangler deploy` |

Wrangler берёт точку входа `src/worker.ts` и каталог `dist/` из `wrangler.jsonc`. Дополнительные секреты приложению не нужны. Для смены основного адреса в canonical, hreflang, robots.txt и sitemap.xml задай переменную сборки `PUBLIC_ORIGIN`. По умолчанию используется `https://orangeflexpromocode.pl`.

Первый деплой проверь на выданном адресе `workers.dev`. Для этого хоста Worker отправляет HTML с заголовком `X-Robots-Tag: noindex`. Проверь переключение языков, ссылки на инструкцию, QR-коды и 404. При подключённой Git-интеграции новые коммиты в `main` публикуются автоматически.

## Переключение домена

В конфигурации нет маршрутов, которые переключают действующий домен при первом деплое. Перед переносом сохрани текущие DNS-записи для корня и `www` и проверь правила перенаправлений.

1. После проверки адреса `workers.dev` открой Worker и выбери **Settings → Domains & Routes → Add → Custom Domain**.
2. Подключи `orangeflexpromocode.pl`. Если существующая запись конфликтует с Custom Domain, замени её только в момент переключения.
3. Проверь перенаправление `www` на основной домен с сохранением пути и параметров. Если оно выполнялось на VPS, перенеси его в Cloudflare Redirect Rules до отключения старого сервиса.
4. Выполни `TEST_URL=https://orangeflexpromocode.pl pnpm test` и проверь HTTPS. Оставь старый сервис доступным до завершения проверки. Для возврата на VPS отключи Custom Domain и восстанови прежние DNS-записи и правила.

## Маршруты и контент

| Язык | Главная | Инструкция |
| --- | --- | --- |
| Польский | / | /instruction |
| Английский | /en | /en/instruction |
| Русский | /ru | /ru/instruction |
| Украинский | /ua | /ua/instruction |

Приоритет выбора языка от высшего к низшему — префикс URL, cookie `NEXT_LOCALE`, заголовок `Accept-Language`, польский язык. Ссылки `/pl` и `/pl/instruction` сохраняют польский язык и перенаправляют на адрес без префикса. Для украинского языка сохранён путь `/ua`, а HTML и hreflang используют код `uk`.

- Маршруты определены в `src/routing.ts`. При добавлении языка или страницы обнови также `assets.run_worker_first` в `wrangler.jsonc` и тесты.
- Тексты страниц находятся в `src/messages/*.json`, метаданные главной — в `src/metadata.ts`.
- Ссылки на приложение и руководство находятся в `src/links.ts`. При замене ссылки на приложение проверь QR-коды в `public/images`, включая фоновые изображения.
- Правила кеширования статики находятся в `public/_headers`. Ответы Worker зависят от предпочтений посетителя и не кешируются.
