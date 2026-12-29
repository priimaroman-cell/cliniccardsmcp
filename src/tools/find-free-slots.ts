import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { freeSlots } from "../domain.js";
import { date, readOnly, type ToolContext } from "./shared.js";

export function findFreeSlots(server: McpServer, { api, reply }: ToolContext) {
  server.registerTool(
    "find_free_slots",
    {
      title: "Вільний час лікарів",
      description: "Вільні проміжки лікарів на одну дату з урахуванням змін, візитів і резервів кабінетів.",
      inputSchema: {
        date,
        doctor: z.string().optional().describe("Прізвище лікаря"),
        duration_minutes: z.number().int().min(5).max(480).default(30),
      },
      annotations: readOnly,
    },
    async ({ date: day, doctor, duration_minutes }) => {
      const [shifts, visits, reserved] = await Promise.all([
        api.shifts(day, day),
        api.visits(day, day),
        api.reserved(day, day),
      ]);
      // Фільтр за лікарем після розрахунку: чужі зміни теж обмежують кабінет
      const slots = freeSlots(day, shifts, visits, reserved, duration_minutes).filter(
        (s) => !doctor || s.doctor.toLocaleLowerCase("uk").includes(doctor.toLocaleLowerCase("uk")),
      );
      return reply({ date: day, duration_minutes, slots });
    },
  );
}
