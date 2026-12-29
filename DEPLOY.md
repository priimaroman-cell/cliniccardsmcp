# Хмара: GitHub → CI → Railway

## 1. GitHub (один раз, на Mac)
Створіть на github.com порожній **приватний** репозиторій, потім:

    cd /Users/vova/Test/ClinicCardMCP
    git init -b main
    git add .
    git status        # .env і cloud.env тут бути не повинно
    git commit -m "Cliniccards MCP"
    git remote add origin git@github.com:ВАШ_ЛОГІН/cliniccards-mcp.git
    git push -u origin main

## 2. Railway (один раз)
1. New Project → Deploy from GitHub repo → cliniccards-mcp.
2. Variables: CLINICCARDS_API_KEY, CONTROL_PLANE_API_KEY, CONTROL_PLANE_TUNNEL_ID.
3. Settings: регіон EU West (Amsterdam), увімкнути Wait for CI.
4. **Не створюйте публічний домен** (Networking): сервер не має авторизації.
5. Зупиніть локальний тунель на Mac. У логах Railway після запиту з ChatGPT має бути `POST /mcp → 200`.

## Новий tool
1. Файл у `src/tools/` за зразком `find-patient.ts`; потрібні дані з API додайте в `types.ts`, `api.ts`, `mock.ts`.
2. Додайте його в `src/tools/index.ts` і напишіть тест.
3. `npm test`, потім `git push`. CI перевірить, Railway задеплоїть.
4. У ChatGPT відкрийте плагін → Refresh → новий чат.

---

# Інший варіант: власний VPS
Досить найменшого сервера (1 vCPU, 1 ГБ). Регіон бажано в ЄС. Вхідні порти, крім SSH, не потрібні.

## 1. Скопіювати проєкт (на Mac, замість IP впишіть адресу сервера)

    cd /Users/vova/Test/ClinicCardMCP
    rsync -av --exclude node_modules --exclude dist --exclude .env --exclude cloud.env ./ root@IP:/opt/cliniccards-mcp/

## 2. Встановити Docker (на сервері)

    ssh root@IP
    curl -fsSL https://get.docker.com | sh

## 3. Вписати ключі (на сервері)

    cd /opt/cliniccards-mcp
    cp cloud.env.example cloud.env
    chmod 600 cloud.env
    nano cloud.env

## 4. Зупинити локальний запуск на Mac (Ctrl+C), потім на сервері

    docker compose --env-file cloud.env up -d --build
    docker compose --env-file cloud.env logs -f

Після запиту з ChatGPT у журналі має бути `POST /mcp → 200`.

## Оновлення
Повторіть крок 1, потім `docker compose --env-file cloud.env up -d --build`.

## Зупинка

    docker compose --env-file cloud.env down
