# Деплой через GitHub, CI та Railway

Для ChatGPT і Claude використовуйте окремі сервіси Railway з одного репозиторію.
Рекомендовано приватний репозиторій. Ключі вводьте тільки у Variables відповідного сервісу.

## ChatGPT через Secure MCP Tunnel

1. У ChatGPT відкрийте **Plugins → + → Add custom MCP server** і перевірте наявність **Tunnel**.
2. [Створіть тунель](https://platform.openai.com/settings/organization/tunnels) і збережіть його ID.
   [Створіть runtime API-ключ](https://platform.openai.com/settings/organization/api-keys) з правами Tunnels Read і Use.
3. У Railway виберіть **New Project → Deploy from GitHub repo → cliniccardsmcp**.
   Залиште стандартну команду Dockerfile, увімкніть **Settings → Wait for CI**.
   **Не створюйте публічний домен і не задавайте MCP_AUTH_TOKEN**.
4. У **Variables** задайте CLINICCARDS_API_KEY=mock, PORT=5000, CONTROL_PLANE_API_KEY
   (runtime ключ) і CONTROL_PLANE_TUNNEL_ID (ID тунелю). Застосуйте зміни.
   Якщо бракує хоча б однієї змінної CONTROL_PLANE, запускається лише сервер.
   За наявності обох і MCP_AUTH_TOKEN запуск блокується. Перевірте **Deployments** та стан тунелю.
5. У формі ChatGPT введіть назву Cliniccards, виберіть **Tunnel**, вкажіть ID.
   Виберіть автентифікацію **Без авторизації** тільки для цього тунелю до локального сервера.
   Перегляньте попередження та створіть плагін. У новому чаті запитайте «Хто записаний на сьогодні?».
   Звірте відповідь із тестовими даними src/mock.ts.
6. Перевіряйте **Usage** у Railway щодня на старті. Тунель може підтримувати постійний трафік.
   Оновлення інструментів описано в [кроці 6](docs/ADDING_TOOL.md).
   Справжній ключ клініки використовуйте лише за згодою клініки, адже відповіді отримує OpenAI.

# Claude через публічний домен і токен


## 1. Репозиторій
Код має лежати в репозиторії GitHub, де ви **власник**: тоді ви самі можете дати Railway доступ.

## 2. Токен
Пароль, за яким сервер пускає Claude. На Mac у Terminal:

    openssl rand -hex 32 | pbcopy

Токен опиниться в буфері обміну. Збережіть його в менеджері паролів. У код, чати та листи не вставляйте.

## 3. Railway
1. Увійдіть на https://railway.com через GitHub.
2. **New Project** → **Deploy from GitHub repo** → ваш репозиторій. Якщо його немає в списку: **Configure GitHub App** → **Only select repositories**.
3. Вкладка **Variables**:

   | Name | Value |
   |---|---|
   | `MCP_AUTH_TOKEN` | токен із кроку 2 |
   | `CLINICCARDS_API_KEY` | `mock` |
   | `PORT` | `5000` |

4. **Settings** → увімкніть **Wait for CI**.
5. **Settings → Networking** → **Generate Domain**, порт `5000`.

Перевірка: у логах є `доступ за токеном`, а `https://ВАШ-ДОМЕН/mcp` у браузері дає помилку 401.

Тариф: спочатку тріал, далі Free (сервіс засинає без навантаження, регіон не вибирається) або платний.
Умови: https://docs.railway.com/reference/pricing/plans

## 4. Claude
1. https://claude.ai/customize/connectors → **Add custom connector**.
2. URL: `https://ВАШ-ДОМЕН/mcp`, назва `Cliniccards`.
3. Sign-in method: **API key**, Send as: **Authorization: Bearer**. У поле вставте лише токен, без слова `Bearer`.
4. **Add**. Має з'явитися **Connected**.
5. У новому чаті: «Хто записаний на сьогодні?»

## Оновлення
`git push` у `main`: CI перевіряє, Railway деплоїть. Якщо додали чи змінили tool, оновіть його список
у Claude: [docs/ADDING_TOOL.md](docs/ADDING_TOOL.md#6-оновіть-список-у-claude).

## Якщо щось не працює

| Симптом | Що перевірити |
|---|---|
| Claude отримує 401 | токен у конекторі та в `MCP_AUTH_TOKEN` однаковий. Щоб змінити: видаліть конектор і додайте знову |
| Домен не відповідає | чи задано `MCP_AUTH_TOKEN` і `PORT`, чи співпадає порт домену |
| Деплой не почався | вкладка **Actions** на GitHub: CI має бути зеленим |
| Claude не бачить новий tool | Disconnect, потім Connect |

## Справжні дані
Ключ Cliniccards замість `mock` вписуйте лише після згоди клініки. Він зберігається тільки в **Variables**.
