import { z } from "zod";
import { today } from "../dates.js";
import type { ClinicApi } from "../types.js";

export interface ToolContext {
  api: ClinicApi;
  reply(data: object): { content: { type: "text"; text: string }[] };
}

export const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d), "Такої дати немає")
  .describe("Дата YYYY-MM-DD");

export const readOnly = { readOnlyHint: true, openWorldHint: false };

export const createContext = (api: ClinicApi, mock: boolean): ToolContext => ({
  api,
  reply: (data) => ({
    content: [{ type: "text", text: JSON.stringify({ test_data: mock, today: today(), ...data }) }],
  }),
});
