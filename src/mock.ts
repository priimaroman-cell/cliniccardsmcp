import { addDays, today } from "./dates.js";
import type { ClinicApi, Patient, ReservedBlock, Shift, Staff, Visit } from "./types.js";

/** Усі люди й телефони тут вигадані. Дати рахуються від сьогодні. */
const patients: Patient[] = [
  { patient_id: "1001", lastname: "Коваленко", firstname: "Олена", phone: "380000000001", birthday: "1988-04-12" },
  { patient_id: "1002", lastname: "Коваленко", firstname: "Андрій", phone: "380000000002", birthday: "1979-11-03" },
  { patient_id: "1003", lastname: "Мельник", firstname: "Ірина", phone: "380000000003", birthday: "1995-07-21" },
  { patient_id: "1004", lastname: "Шевчук", firstname: "Дмитро", phone: "380000000004", birthday: null },
  { patient_id: "1005", lastname: "Мар'яненко", firstname: "Софія", phone: "380000000005", birthday: "2012-02-09" },
];

const staff: Staff[] = [
  { doctor_id: "33", lastname: "Тестова", firstname: "Ірина", role: "ADMIN" },
  { doctor_id: "11", lastname: "Бондар", firstname: "Наталія", role: "DOCTOR" },
  { doctor_id: "22", lastname: "Ткаченко", firstname: "Олег", role: "DOCTOR" },
];

const cabinets = { "1": "Кабінет 1", "2": "Кабінет 2" } as const;
const doctorName = (id: string) => {
  const s = staff.find((x) => x.doctor_id === id)!;
  return `${s.lastname} ${s.firstname}`;
};

const at = (date: string, time: string) => `${date} ${time}:00`;

function range(from: string, to: string): string[] {
  const days: string[] = [];
  for (let d = from; d <= to && days.length < 62; d = addDays(d, 1)) days.push(d);
  return days;
}

const isSunday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() === 0;

export class MockClinicApi implements ClinicApi {
  constructor(private base = today()) {}

  async patients() { return patients; }
  async desks() { return [{ id: 1, name: "Каса", currency: "UAH" }]; }
  async payments(from: string, to: string) {
    return [
      { payment_id: 1, date: this.base, amount: "100.10", type: "CASH", subclinics_id: 11, cash_desk_id: 1 },
      { payment_id: 2, date: this.base, amount: "-0.20", type: "CASH", subclinics_id: 11, cash_desk_id: 1 },
      { payment_id: 3, date: this.base, amount: 50, type: "CARD", subclinics_id: 22, currency: "EUR" },
      { payment_id: 4, date: addDays(this.base, -1), amount: 50, type: "CARD", cash_desk_id: 1 },
    ].filter(p => p.date >= from && p.date <= to);
  }
  async expenses(from: string, to: string) {
    if (from > this.base || to < this.base) return [];
    const fields = { date_issued: this.base, subclinic: { id: 11 }, spendings_category: { name: "Матеріали" },
      payments: [{ cash_desk_id: 1 }] };
    return [
      { ...fields, id: 1, amount: "500", paid: "150", payment_status: "Partial" },
      { ...fields, id: 2, amount: "-20", paid: "-20", payment_status: "Paid" },
      { ...fields, id: 3, amount: "40", paid: 0, payment_status: "Unpaid", payments: [] },
    ];
  }
  async planOwners(id: string) {
    if (!patients.some(p => p.patient_id === id)) return [];
    return [{ patient_id: id, plans: id === "1001" ? [71, 72] : [], main_plans_id: id === "1001" ? "71" : null }];
  }
  async plans(from: string, to: string) {
    if (from > this.base || to < this.base) return [];
    return [
      { plan_id: "71", plan_name: "Основний", stages_list: { "5": "Терапія" }, plan_total: "800" },
      { plan_id: "72", plan_name: "Альтернатива", stages_list: null },
    ];
  }
  async planItems(from: string, to: string) {
    if (from > this.base || to < this.base) return [];
    const item = { patient_id: "1001", plan_id: 71, stage_id: 5, plan_item_id: 1,
      name: "Реставрація", tooth: 26, status: "NEW", price: "800" };
    return [item, { ...item, patient_id: "1002", plan_item_id: 2, name: "Чужа робота" },
      { ...item, plan_id: 99, plan_item_id: 3 }];
  }
  async staff() { return staff; }

  async shifts(from: string, to: string): Promise<Shift[]> {
    return range(from, to).filter((d) => !isSunday(d)).flatMap((date) =>
      ([["11", "1", "09:00", "17:00"], ["22", "2", "11:00", "19:00"]] as const).map(
        ([doctor_id, cabinet, start, end]) => ({
          schedule_shift_id: `${date}-${doctor_id}`,
          schedule_cabinets_id: cabinet,
          schedule_cabinet_name: cabinets[cabinet],
          doctor: doctorName(doctor_id),
          doctor_id,
          shift_start: at(date, start),
          shift_end: at(date, end),
        }),
      ),
    );
  }

  async visits(from: string, to: string): Promise<Visit[]> {
    const rows = [
      [0, "10:00", "11:00", "1001", "11", "1", "CONFIRMED", "Консультація"],
      [0, "12:00", "13:30", "1003", "22", "2", "PLANNED", "Лікування карієсу"],
      [1, "09:00", "10:00", "1004", "11", "1", "PLANNED", "Професійна гігієна"],
      [1, "14:00", "15:00", "1002", "11", "1", "CANCELLED", "Огляд"],
      [2, "15:00", "16:00", "1005", "22", "2", "NOT_CONFIRMED", "Огляд дитини"],
    ] as const;

    return rows.map(([offset, start, end, patient_id, doctor_id, cabinet, status, note], i) => {
      const date = addDays(this.base, offset);
      return {
        visit_id: String(5000 + i),
        patient_id, status, note, doctor_id,
        doctor: doctorName(doctor_id),
        visit_start: at(date, start),
        visit_end: at(date, end),
        cabinet_id: cabinet,
        cabinet: cabinets[cabinet],
      };
    }).filter((v) => v.visit_start.slice(0, 10) >= from && v.visit_start.slice(0, 10) <= to);
  }

  async reserved(from: string, to: string): Promise<ReservedBlock[]> {
    return range(from, to).map((date) => ({
      schedule_cabinets_id: "1",
      space_start: at(date, "13:00"),
      space_end: at(date, "14:00"),
    }));
  }
}
