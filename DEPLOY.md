# Хмара: GitHub → CI → Railway → Claude

## 1. Токен (один раз, на Mac)
Команда створює випадковий токен і кладе його в буфер обміну, не показуючи на екрані:

    openssl rand -hex 32 | pbcopy

Збережіть його в менеджері паролів. У код, чати та листи не вставляйте.

## 2. Railway (один раз)
1. New Project → Deploy from GitHub repo → cliniccardsmcp.
2. Variables: `MCP_AUTH_TOKEN` (токен із кроку 1), `CLINICCARDS_API_KEY` = `mock`.
3. Settings: увімкнути Wait for CI.
4. Settings → Networking → Generate Domain. Без `MCP_AUTH_TOKEN` сервер ззовні недоступний.

## 3. Claude
1. Додайте власний конектор з адресою `https://ВАШ-ДОМЕН.up.railway.app/mcp`.
2. Заголовок запиту: `authorization`, значення `Bearer ` + токен (з пробілом після Bearer).
3. У логах Railway після запиту має бути `POST /mcp → 200`. Статус 401 означає неправильний токен.

Справжній ключ Cliniccards впишіть замість `mock` лише після згоди клініки.

## Новий tool
1. Файл у `src/tools/` за зразком `find-patient.ts`; потрібні дані з API додайте в `types.ts`, `api.ts`, `mock.ts`.
2. Додайте його в `src/tools/index.ts` і напишіть тест.
3. `npm test`, потім `git push`. CI перевірить, Railway задеплоїть.
4. У Claude відкрийте конектор Cliniccards → ⋯ → Disconnect, потім Connect. Без цього Claude показує старий список tools. Далі новий чат.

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
