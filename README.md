# Learning Platform в Kubernetes

Развёртывание рассчитано на одну ноду kubeadm с Calico. На каждый сервис, которому нужен PostgreSQL, создаётся отдельный CloudNativePG Cluster с одной репликой. Приложения развёртываются отдельными Helm-релизами.

## Оглавление

- [Порядок запуска](#порядок-запуска)
- [Инфраструктура](#инфраструктура)
- [Go-сервисы](#go-сервисы)
- [CI/CD и миграции](#cicd-и-миграции)
- [Проверка релиза](#проверка-релиза)

## Порядок запуска

1. Kubernetes, Calico, CoreDNS, Helm и StorageClass `local-path`.
2. CloudNativePG, `tutors-pg`, Vault и Tutors. Шаблон первого релиза уже есть в репозитории.
3. `users-pg` и Users, затем Redis, Auth и API Gateway. Через Gateway проверить регистрацию, вход и `GET /api/user/data`.
4. Subjects, Groups, Lessons, затем MongoDB и Board, затем MinIO/S3, Media и Materials.
5. Мониторинг Gateway можно подключить сразу после его запуска. Для внешнего доступа добавить Traefik, TLS и фронтенд. Argo CD подключать при переходе на GitOps.

## Инфраструктура

| Блок | Настройка | Проверка |
|---|---|---|
| Calico и CoreDNS | Pod CIDR из kubeadm должен совпадать с пулом Calico | `kubectl get nodes`, `kubectl get tigerastatus`, запрос по короткому имени Service из пода |
| Local Path Provisioner | StorageClass `local-path`; каждый stateful-релиз явно указывает класс | PVC становится `Bound` после запуска пода, данные переживают его пересоздание |
| CloudNativePG | Один оператор в `cnpg-system`; отдельный Cluster в `data` для каждой базы | `kubectl -n data get clusters,pods,pvc,svc` |
| Vault | Один StatefulSet с Raft и PVC в `vault`. Движок **KV v2 `secret`**. После ручного unseal `Sealed: false` | `kubectl -n vault exec vault-0 -- vault status` |
| Redis | Один экземпляр с аутентификацией и ClusterIP в `data`. URI для Auth и Gateway в записи `local/redis` | Аутентифицированный `PING` возвращает `PONG` |
| MongoDB | Один экземпляр с PVC и ClusterIP в `data`. Пользователь с доступом к базе `board` | `ping` из `mongosh`, создание и чтение доски |
| MinIO/S3 | Один экземпляр с PVC либо внешний S3-совместимый endpoint. Создать бакет и выдать Media доступ к нему | Загрузка и скачивание через приложение |
| Prometheus и Grafana | `kube-prometheus-stack` в `monitoring`, PVC для Prometheus и `ServiceMonitor` для Gateway | Target `UP`, графики запросов, ошибок и p95 |
| Metrics Server, опционально | Ресурсные метрики для `kubectl top` и HPA | `kubectl top nodes`, `kubectl top pods -A` |
| Loki и Alloy, опционально | Loki хранит логи, Alloy собирает логи контейнеров | В Grafana Explore видны записи Gateway по namespace и pod |
| Traefik и TLS | Внешний вход для фронтенда и Gateway. На bare VPS отдельно обеспечить доставку трафика 80/443 | HTTPS, вход в браузере и WebSocket |
| Argo CD | GitOps после первых стабильных релизов. При передаче релиза Argo CD убрать прямой Helm upgrade из CI для него | Application `Synced` и `Healthy` |

Базы, Vault и Grafana остаются на внутренних адресах. Для Vault и Grafana доступ администратора через SSH и `kubectl port-forward`. Бэкапы PostgreSQL, Vault Raft и объектов хранить вне VPS и проверять восстановление.

## Go-сервисы

Порты ниже соответствуют Compose. В текущем чарте один основной порт Service; для Board дополнительно нужен HTTP Service на `8060`. Указанные пути Vault относительны к KV v2 mount `secret`. Числа, которые конфиг преобразует через `Atoi`, задать строками.

| Релиз | Порт | Постоянные данные | Записи Vault после `learning-platform/local/` | Проверка |
|---|---:|---|---|---|
| `tutors` | 50059 | `tutors-pg` → `tutor_db` | `tutors` | gRPC `tutor.Tutor/GetTutors` |
| `users` | 50052 | `users-pg` → `user_db` | `users` | Получение пользователя или профиля |
| `auth` | 50051 | Redis; отдельный PostgreSQL в текущем запуске не используется | `auth`, `security`, `redis`, `service` | Регистрация и вход |
| `api-gateway` | 8001 HTTP | Redis | `api-gateway`, `security`, `redis`, `service` | `/metrics`, вход и профиль |
| `subjects` | 50055 | `subjects-pg` → `subject_db` | `subjects` | Список предметов |
| `groups` | 50054 | `groups-pg` → `group_db` | `groups` | Группа и её участники |
| `lessons` | 50053 | `lessons-pg` → `lesson_db` | `lessons` | Создание и чтение урока |
| `board` | 50060 gRPC, 8060 HTTP/WS | `board-pg` → `board_db`, MongoDB `board` | `board`, `mongo` | Создание доски, WebSocket в двух вкладках |
| `media` | 50057 | MinIO/S3 | `media`, `minio` | Загрузка и скачивание объекта |
| `materials` | 50058 | `materials-pg` → `material_db`, Media в сценарии работы с файлами | `materials` | Создание материала и скачивание файла |
| `schedules` | 50056 | Отдельный `schedule_db` при включении | Текущий код читает `DBDSN`, `LOG_LEVEL` и `GRPC_SERVER_ADDRESS` из окружения | Ручной тест расписания; сервис отключён в Compose |

- Для обычного сервиса укажи `LOG_LEVEL=info`, `GRPC_SERVER_ADDRESS=0.0.0.0:<порт>` и, если используется PostgreSQL, серверный `DBDSN` из Secret CloudNativePG. Gateway использует `SERVER_ADDRESS=0.0.0.0:8001`, Board дополнительно `SERVER_ADDRESS=0.0.0.0:8060`.
- `security`: `SIGNED_KEY`, `SALT` для Auth, `ACCESS_TOKEN_LIVE_TIME`, `REFRESH_TOKEN_LIVE_TIME`. У Auth и Gateway один ключ подписи. Auth также ожидает `ISSUER` и строковый `DBDSN` в собственной записи; для текущего кода Auth `DBDSN` может быть пустой строкой.
- `redis`: `REDIS_URL`. `mongo`: `MONGO_URI`. `minio`: `MINIO_URL` в формате `host:port`, `MINIO_BUCKET`, `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`. Проверить текущий режим TLS в [клиенте Media](learning_platform_media/internal/s3/s3.go), прежде чем указывать внешний HTTPS-endpoint.
- `service`: `AUTH_SERVICE_URL`, `USER_SERVICE_URL`, `LESSON_SERVICE_URL`, `GROUP_SERVICE_URL`, `SUBJECT_SERVICE_URL`, `SCHEDULE_SERVICE_URL`, `MEDIA_SERVICE_URL`, `MATERIAL_SERVICE_URL`, `TUTOR_SERVICE_URL`, `BOARD_SERVICE_URL`, `BOARD_SERVICE_HTTP_URL`. Например, `users:50052` и `http://board-http:8060` в одном namespace. Gateway ожидает каждый ключ, включая адрес ещё не запущенного сервиса.
- Каждому приложению выдать policy с `read` только на его записи, например `secret/data/learning-platform/local/users`. Токен передавать через Kubernetes Secret `<сервис>-vault` с ключом `VAULT_TOKEN`. При использовании временного токена его истечение может заблокировать рестарт пода.

## CI/CD и миграции

Текущий [workflow Tutors](.github/workflows/tutors.yml) запускается при изменениях Tutors, `deploy/` или файла workflow. В `main` после сборки и публикации образа с тегом SHA job `deploy` передаётся Linux-runner с меткой `k8s-deploy`. У пользователя runner должны работать `kubectl` и `helm`.

1. Для следующего сервиса подготовить release Dockerfile и свой workflow по примеру Tutors.
2. Для сервиса с PostgreSQL создать отдельный Cluster, запись в Vault, Kubernetes Secret с токеном и Job миграций по примеру [tutors-migrate.yaml](deploy/jobs/tutors-migrate.yaml). Подставить свой каталог миграций, имя ConfigMap и Secret `<cluster>-app`.
3. Runner берёт SQL из checkout, создаёт ConfigMap и запускает Job в `data`. После успеха Job выполняет Helm upgrade в `learning-platform`. Повторный запуск применяет только новые миграции.
4. Для публичного GHCR Secret скачивания образа не требуется. Для приватного — `imagePullSecrets` с доступом на чтение пакета. В текущем workflow имя Secret задаётся переменной `TUTORS_IMAGE_PULL_SECRET`.

```bash
helm lint deploy/charts/go-service -f deploy/values/tutors.yaml \
  --set-string image.tag=check
```

Чарт [go-service](deploy/charts/go-service/Chart.yaml) и [values Tutors](deploy/values/tutors.yaml) можно использовать как основу для остальных релизов. У каждого сервиса свой тег опубликованного образа.

## Проверка релиза

```bash
kubectl -n learning-platform rollout status deployment/tutors --timeout=90s
kubectl -n learning-platform logs deployment/tutors --tail=40
kubectl -n learning-platform port-forward svc/tutors 50059:50059
```

В другом терминале на VPS:

```bash
grpcurl -plaintext -max-time 10 -d '{"page":1,"limit":10}' \
  127.0.0.1:50059 tutor.Tutor/GetTutors
```

На пустой базе успешный ответ может быть `{}`. TCP readiness проверяет только порт. При ошибке деплоя сначала смотреть `kubectl describe pod`, Events и `kubectl logs --previous`. При сбое Vault проверить `Sealed`, KV mount, точный путь policy и токен. Не выводить DSN и токены в логи.
