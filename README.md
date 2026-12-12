# Orange Flex Promocode

Многоязычный сайт на Astro с адаптером Node.js в режиме standalone. Страницы формируются на сервере для выбора языка по запросу. Карта сайта и robots.txt создаются при сборке. В браузере JavaScript нужен только для меню.

## Локальный запуск

Используются Node.js 24 и pnpm 11.9.0. Версия pnpm закреплена в package.json.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

По умолчанию сайт доступен на http://localhost:4321.

## Проверка и сборка

```sh
pnpm check
pnpm build
pnpm start
```

Команда `pnpm start` запускает собранный сервер. Хост и порт можно задать переменными `HOST` и `PORT`. Для проверки уже запущенной сборки выполните в другом терминале `pnpm test`. По умолчанию тесты обращаются к http://127.0.0.1:4321. Другой адрес задаётся через `TEST_URL`.

## Языки и контент

| Язык | Главная | Инструкция |
| --- | --- | --- |
| Польский | / | /instruction |
| Английский | /en | /en/instruction |
| Русский | /ru | /ru/instruction |
| Украинский | /ua | /ua/instruction |

Приоритет выбора языка от высшего к низшему — префикс URL, cookie `NEXT_LOCALE`, заголовок `Accept-Language`, польский язык. Ссылки `/pl` и `/pl/instruction` сохраняют выбор польского языка и перенаправляют на адрес без префикса. Для украинского языка исторический путь `/ua` сохранён, а HTML и hreflang используют код `uk`.

- Тексты страниц находятся в `src/messages/*.json`, метаданные главной — в `src/metadata.ts`.
- Ссылки на приложение и руководство находятся в `src/links.ts`. При замене ссылки на приложение проверьте QR-коды в `public/images`, включая фоновые изображения.
- Для смены домена задайте `PUBLIC_ORIGIN` в окружении команды сборки или как Docker build arg. Поддерживается прежнее имя `NEXT_PUBLIC_ORIGIN`. По умолчанию используется https://orangeflexpromocode.pl.

## Docker и развёртывание

Для локальной проверки образа без внешней сети Compose можно использовать следующие команды.

```sh
docker build -t orangeflexpromocode-astro .
docker run --rm -p 127.0.0.1:4321:3018 orangeflexpromocode-astro
```

Production Compose сохраняет имя контейнера `orangeflexpromocode`, внутренний порт 3018 и внешнюю сеть `lignin`. Этот контейнер заменяет прежний сервис при развёртывании. Порт на хосте через Compose не публикуется.

Workflow `.github/workflows/deploy.yaml` запускается при push в main или вручную. Он использует секреты `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PATH`. Укажите отдельный каталог приложения в формате `~/path`. Синхронизация через `rsync --delete` удаляет из целевого каталога лишние файлы, кроме исключений из workflow.
