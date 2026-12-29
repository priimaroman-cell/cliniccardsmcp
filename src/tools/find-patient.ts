import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchPatients } from "../domain.js";
import { readOnly, type ToolContext } from "./shared.js";

export function findPatient(server: McpServer, { api, reply }: ToolContext) {
  server.registerTool(
    "find_patient",
    {
      title: "Знайти пацієнта",
      description: "Шукає пацієнта за прізвищем та/або ім'ям (можна початок слова) чи за телефоном.",
      inputSchema: { query: z.string().min(2).describe("Прізвище, ім'я або телефон") },
      annotations: readOnly,
    },
    async ({ query }) => {
      const found = searchPatients(await api.patients(), query);
      return reply({
        total: found.length,
        patients: found.slice(0, 10).map((p) => ({
          patient_id: p.patient_id,
          name: `${p.lastname} ${p.firstname}`,
          phone: p.phone,
          birthday: p.birthday,
        })),
      });
    },
  );
}
