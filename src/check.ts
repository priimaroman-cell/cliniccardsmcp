/** Перевірка API: лише читання, друкує тільки кількість записів, назви та типи полів. */
import { createApi, mock } from "./config.js";
import { addDays, today } from "./dates.js";

const api = createApi();
const from = addDays(today(), -7);
const to = addDays(today(), 7);

const checks: [string, () => Promise<object[]>, string[]][] = [
  ["patients", () => api.patients(), ["patient_id", "lastname", "firstname", "phone", "birthday"]],
  ["staff", () => api.staff(), ["doctor_id", "lastname", "firstname", "role"]],
  ["visits", () => api.visits(from, to), ["visit_id", "patient_id", "status", "doctor", "doctor_id", "visit_start", "visit_end", "note", "cabinet", "cabinet_id"]],
  ["shifts", () => api.shifts(from, to), ["schedule_shift_id", "schedule_cabinets_id", "schedule_cabinet_name", "doctor", "doctor_id", "shift_start", "shift_end"]],
  ["reserved", () => api.reserved(from, to), ["schedule_cabinets_id", "space_start", "space_end"]],
];

console.log(`Режим: ${mock ? "МОК (ключ не вписаний)" : "робочий API"}, період ${from} … ${to}`);

for (const [name, load, expected] of checks) {
  try {
    const rows = (await load()) as Record<string, unknown>[];
    console.log(`\n${name}: ${rows.length} записів`);
    if (!rows.length) continue;
    for (const field of expected) {
      const types = new Set(rows.map((r) => (r[field] === null ? "null" : typeof r[field])));
      console.log(`  ${types.has("undefined") ? "✗" : "✓"} ${field}: ${[...types].join(" | ")}`);
    }
  } catch (error) {
    process.exitCode = 1;
    console.log(`\n${name}: ПОМИЛКА ${error instanceof Error ? error.message : error}`);
  }
}
