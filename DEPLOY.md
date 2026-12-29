# Деплой: GitHub → CI → Railway → Claude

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
