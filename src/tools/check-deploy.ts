import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readOnly, type ToolContext } from "./shared.js";

/** Пробний tool: показує, що нова версія сервера дійшла до клієнта. Після перевірки можна видалити. */
export function checkDeploy(server: McpServer, { reply }: ToolContext) {
  server.registerTool(
    "check_deploy",
    {
      title: "Перевірка деплою",
      description: "Пробний tool: повідомляє, яка версія сервера зараз працює.",
      inputSchema: {},
      annotations: readOnly,
    },
    // RAILWAY_GIT_COMMIT_SHA Railway задає сам; локально його немає
    async () => reply({ message: "CI/CD працює", commit: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? "локально" }),
  );
}
