# Cliniccards MCP

Локальний MCP-сервер (TypeScript) для ChatGPT. Поки лише читання.

| Tool | Що робить |
|---|---|
| `find_patient` | пошук пацієнта за прізвищем, ім'ям або телефоном |
| `list_visits` | записи за період до 31 дня |
| `find_free_slots` | вільний час лікарів на дату |

## Запуск

Потрібен Node.js 20.12 або новіший.

```bash
cd /Users/vova/Test/ClinicCardMCP
npm install
npm test
npm start          # http://127.0.0.1:5000/mcp
```

## Хмара та Claude

Якщо задано `MCP_AUTH_TOKEN` (мінімум 32 символи), сервер приймає запити ззовні, але лише із заголовком
`Authorization: Bearer <токен>`. Без нього працює тільки локально. Кроки для Railway: [DEPLOY.md](DEPLOY.md).

## API-ключ

У `.env` зараз `CLINICCARDS_API_KEY=mock`: дані вигадані, запитів у Cliniccards немає.
Коли буде ключ (Налаштування → Інше → Налаштування закладу → API-ключ), впишіть його замість `mock`
і перезапустіть сервер. Увага: генерація нового ключа вимикає старий.

## Підключення до ChatGPT через Secure MCP Tunnel (голос)

1. Створіть тунель: https://platform.openai.com/settings/organization/tunnels (скопіюйте `tunnel_...`).
2. Створіть runtime API-ключ OpenAI з правами Tunnels Read і Use:
   https://platform.openai.com/settings/organization/api-keys
3. У першому терміналі: `npm start`.
4. У другому:

```bash
brew install openai/tools/tunnel-client
export CONTROL_PLANE_API_KEY='ваш-ключ-OpenAI'
tunnel-client run --control-plane.tunnel-id tunnel_... --mcp.server-url http://127.0.0.1:5000/mcp
```

5. У ChatGPT: Plugins → + → Add custom MCP server → Connection: Tunnel → виберіть тунель.
   Authentication: без авторизації.
6. Спочатку перевірте текстом («Хто записаний на сьогодні?»), потім голосом (Live).

Команди тунелю взяті з https://github.com/openai/tunnel-client і тут не перевірялись.
Якщо щось не збігається: `tunnel-client help quickstart`.

## Варіант без тунелю: десктопний застосунок ChatGPT (STDIO)

Спершу `npm run build`, далі Settings → MCP servers → Add server → STDIO:

- command: `node`
- arguments: `/Users/vova/Test/ClinicCardMCP/dist/src/stdio.js`

Чи працює такий сервер із голосовим режимом, не підтверджено.

## Обмеження

- Вільний час рахується зі змін лікарів; свята й графік клініки окремо не перевіряються.
- Список пацієнтів кешується на 5 хвилин.
- Відповіді Cliniccards не перевірялись на живому API: мок зроблений за прикладами з документації.
- Дані пацієнтів із відповідей tools потрапляють в OpenAI. Погодьте це з клінікою перед справжнім ключем.
