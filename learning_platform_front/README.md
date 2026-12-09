# Фронтенд Learning Platform

React, TypeScript и Vite. Для локального запуска установите зависимости через `npm ci`, задайте в `.env.local` переменную `VITE_SERVER_ENDPOINT` с адресом API Gateway и выполните `npm run dev`. В Kubernetes Nginx передаёт запросы `/api/` и WebSocket доски на внутренний Service Gateway.

Для открытия файлов по ключу объекта задайте `VITE_S3_URL` с доступным браузеру адресом бакета. Для сборки в GitHub Actions используется переменная репозитория `FRONTEND_S3_URL`. Загрузка файлов идёт через авторизованный запрос к API Gateway.

Команда `npm run build` проверяет типы и создаёт production-сборку в `dist`. Workflow [front.yml](../.github/workflows/front.yml) собирает [Dockerfile.release](Dockerfile.release), проверяет выдачу SPA и JavaScript, публикует образ с тегом SHA в GHCR и разворачивает его через Helm в namespace `learning-platform`. Параметры релиза находятся в [deploy/values/front.yaml](../deploy/values/front.yaml).

Разделы с примерами помечены в интерфейсе. Данные профиля, групп, расписания, досок, репетиторов и материалов загружаются через API.
