import { toMinutes, toTime } from "./dates.js";
import type { Patient, ReservedBlock, Shift, Visit } from "./types.js";

const normalize = (s: string) => s.toLocaleLowerCase("uk").replace(/['’ʼ`]/g, "").trim();

/** Пошук за частиною прізвища/імені або за телефоном: в API пошуку за ім'ям немає. */
export function searchPatients(patients: Patient[], query: string): Patient[] {
  const digits = query.replace(/\D/g, "");
  if (digits.length >= 7 && !/\p{L}/u.test(query)) {
    return patients.filter((p) => (p.phone ?? "").replace(/\D/g, "").endsWith(digits));
  }
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return patients.filter((p) => {
    const names = [normalize(p.lastname), normalize(p.firstname)];
    return words.every((w) => names.some((n) => n.startsWith(w)));
  });
}

export interface FreeSlot {
  doctor: string;
  doctor_id: string;
  cabinet: string;
  cabinet_id: string;
  from: string;
  to: string;
}

const INACTIVE = new Set(["CANCELLED", "MOVED", "DID_NOT_COME"]);

/**
 * Вільні проміжки в межах змін одного дня.
 * Кабінет займає будь-який візит, навіть скасований (так перевіряє API).
 * Лікаря займають лише активні візити в будь-якому кабінеті (API цього не перевіряє).
 */
export function freeSlots(
  date: string,
  shifts: Shift[],
  visits: Visit[],
  reserved: ReservedBlock[],
  minMinutes: number,
): FreeSlot[] {
  // Проміжок доби у хвилинах, обрізаний до вибраної дати
  const span = (start: string, end: string): [number, number] | null => {
    if (start.slice(0, 10) > date || end.slice(0, 10) < date) return null;
    return [
      start.slice(0, 10) < date ? 0 : toMinutes(start),
      end.slice(0, 10) > date ? 24 * 60 : toMinutes(end),
    ];
  };

  return shifts.flatMap((shift) => {
    const window = span(shift.shift_start, shift.shift_end);
    if (!window) return [];
    const cabinet = shift.schedule_cabinets_id;

    const busy = [
      ...visits
        .filter((v) => v.cabinet_id === cabinet || (v.doctor_id === shift.doctor_id && !INACTIVE.has(v.status)))
        .map((v) => span(v.visit_start, v.visit_end)),
      ...reserved.filter((r) => r.schedule_cabinets_id === cabinet).map((r) => span(r.space_start, r.space_end)),
    ].filter((x): x is [number, number] => x !== null);

    // API не дозволяє візит, усередині якого починається інша зміна цього кабінету
    for (const other of shifts) {
      const s = other.schedule_cabinets_id === cabinet ? span(other.shift_start, other.shift_end) : null;
      if (s) busy.push([s[0], s[0]]);
    }
    busy.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const slots: FreeSlot[] = [];
    let cursor = window[0];
    for (const [start, end] of [...busy, [window[1], window[1]] as [number, number]]) {
      const gapEnd = Math.min(start, window[1]);
      if (gapEnd - cursor >= minMinutes) {
        slots.push({
          doctor: shift.doctor,
          doctor_id: shift.doctor_id,
          cabinet: shift.schedule_cabinet_name,
          cabinet_id: cabinet,
          from: toTime(cursor),
          to: toTime(gapEnd),
        });
      }
      cursor = Math.max(cursor, end);
    }
    return slots;
  });
}
