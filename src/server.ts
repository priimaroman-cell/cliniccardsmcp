import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { today, TIME_ZONE } from "./dates.js";
import { tools } from "./tools/index.js";
import { createContext } from "./tools/shared.js";
import type { ClinicApi } from "./types.js";

export function createServer(api: ClinicApi, mock: boolean): McpServer {
  const server = new McpServer(
    { name: "cliniccards", version: "0.1.0" },
    {
      instructions:
        `Дані стоматологічної клініки (лише читання). Сьогодні ${today()}, часовий пояс ${TIME_ZONE}. ` +
        (mock ? "УВАГА: тестовий режим, дані вигадані, скажи про це користувачу. " : "") +
        "Якщо пацієнтів знайдено кілька, перепитай, кого саме мають на увазі. Відповідай коротко.",
    },
  );

  const context = createContext(api, mock);
  for (const register of tools) register(server, context);

  return server;
}
