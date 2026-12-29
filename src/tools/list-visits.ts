import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { addDays, today } from "../dates.js";
import { date, readOnly, type ToolContext } from "./shared.js";

export function listVisits(server: McpServer, { api, reply }: ToolContext) {
  server.registerTool(
    "list_visits",
    {
      title: "Записи на прийом",
      description: "Візити за період (не більше 31 дня). Без дат: сьогодні.",
      inputSchema: {
        from: date.optional(),
        to: date.optional(),
        doctor: z.string().optional().describe("Прізвище лікаря"),
        patient_id: z.string().optional().describe("ID з find_patient"),
      },
      annotations: readOnly,
    },
    async ({ from = today(), to = from, doctor, patient_id }) => {
      if (to < from || to > addDays(from, 30)) throw new Error("Період має бути від 1 до 31 дня");
      const [visits, patients] = await Promise.all([api.visits(from, to), api.patients()]);
      const names = new Map(patients.map((p) => [p.patient_id, `${p.lastname} ${p.firstname}`]));
      const rows = visits
        .filter((v) => !patient_id || v.patient_id === patient_id)
        .filter((v) => !doctor || v.doctor.toLocaleLowerCase("uk").includes(doctor.toLocaleLowerCase("uk")))
        .sort((a, b) => a.visit_start.localeCompare(b.visit_start));
      return reply({
        from,
        to,
        total: rows.length,
        visits: rows.slice(0, 100).map((v) => ({
          visit_id: v.visit_id,
          start: v.visit_start.slice(0, 16),
          end: v.visit_end.slice(11, 16),
          status: v.status,
          patient: names.get(v.patient_id) ?? "архівний або невідомий пацієнт",
          doctor: v.doctor,
          cabinet: v.cabinet,
          note: v.note,
        })),
      });
    },
  );
}
