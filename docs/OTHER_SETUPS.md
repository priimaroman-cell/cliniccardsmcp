# Інші варіанти підключення

Для Railway див. [DEPLOY.md](../DEPLOY.md). Там тунель працює в одному контейнері з сервером. Нижче наведено альтернативи. Ці варіанти лишилися з початкової версії проєкту;
з поточним кодом вони повністю не перевірялись.

## ChatGPT через Secure MCP Tunnel (локально)

За довідкою OpenAI власні MCP-сервери доступні не на всіх тарифах, перевірте свій:
https://help.openai.com/en/articles/12584461

1. Створіть тунель: https://platform.openai.com/settings/organization/tunnels (скопіюйте `tunnel_...`).
2. Створіть runtime API-ключ OpenAI з правами Tunnels Read і Use:
   https://platform.openai.com/settings/organization/api-keys
3. `brew install openai/tools/tunnel-client`
4. `./start.command` запустить сервер і тунель та запитає ID і ключ.
5. У ChatGPT: Plugins → + → Add custom MCP server → Connection: Tunnel. Authentication: без авторизації.

`MCP_AUTH_TOKEN` для тунелю не задавайте: тунель його не надсилає.

## STDIO (десктопний застосунок на тому самому комп'ютері)

`npm run build`, далі додайте STDIO-сервер:

- command: `node`
- arguments: `/шлях/до/проєкту/dist/src/stdio.js`

## Власний VPS (сервер і тунель OpenAI у Docker)

Досить найменшого сервера (1 vCPU, 1 ГБ). Вхідні порти, крім SSH, не потрібні.

1. Скопіюйте проєкт (замість IP впишіть адресу):

       rsync -av --exclude node_modules --exclude dist --exclude .env --exclude cloud.env ./ root@IP:/opt/cliniccards-mcp/

2. На сервері встановіть Docker: `curl -fsSL https://get.docker.com | sh`
3. Впишіть ключі:

       cd /opt/cliniccards-mcp
       cp cloud.env.example cloud.env
       chmod 600 cloud.env
       nano cloud.env

4. Запуск і логи:

       docker compose --env-file cloud.env up -d --build
       docker compose --env-file cloud.env logs -f

Зупинка: `docker compose --env-file cloud.env down`
