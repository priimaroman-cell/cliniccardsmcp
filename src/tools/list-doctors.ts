import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readOnly, type ToolContext } from "./shared.js";

export function listDoctors(server: McpServer, { api, reply }: ToolContext) {
  server.registerTool(
    "list_doctors",
    {
      title: "Лікарі клініки",
      description: "Список лікарів клініки з їхніми ID.",
      inputSchema: {},
      annotations: readOnly,
    },
    async () => {
      const staff = await api.staff();
      return reply({
        doctors: staff
          .filter((s) => s.role === "DOCTOR")
          .map((s) => ({ doctor_id: s.doctor_id, name: `${s.lastname} ${s.firstname}` })),
      });
    },
  );
}
