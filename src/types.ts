/** Поля відповідей Cliniccards API, які ми використовуємо. */
export interface Patient {
  patient_id: string;
  lastname: string;
  firstname: string;
  phone: string | null;
  birthday: string | null;
}

export interface Staff {
  doctor_id: string;
  lastname: string;
  firstname: string;
  role: string;
}

export interface Visit {
  visit_id: string;
  patient_id: string;
  status: string;
  doctor: string;
  doctor_id: string;
  visit_start: string; // "YYYY-MM-DD HH:MM:SS"
  visit_end: string;
  note: string;
  cabinet: string;
  cabinet_id: string;
}

export interface Shift {
  schedule_shift_id: string;
  schedule_cabinets_id: string;
  schedule_cabinet_name: string;
  doctor: string;
  doctor_id: string;
  shift_start: string;
  shift_end: string;
}

export interface ReservedBlock {
  schedule_cabinets_id: string;
  space_start: string;
  space_end: string;
}

export interface ClinicApi {
  payments(from: string, to: string): Promise<Payment[]>;
  expenses(from: string, to: string): Promise<Spending[]>;
  desks(): Promise<Desk[]>;
  planOwners(id: string): Promise<PlanOwner[]>;
  plans(from: string, to: string): Promise<Plan[]>;
  planItems(from: string, to: string): Promise<PlanItem[]>;
  patients(): Promise<Patient[]>;
  staff(): Promise<Staff[]>;
  visits(from: string, to: string): Promise<Visit[]>;
  shifts(from: string, to: string): Promise<Shift[]>;
  reserved(from: string, to: string): Promise<ReservedBlock[]>;
}

export type Id = string | number;
export interface PlanOwner {
  patient_id: Id;
  plans: Id[] | null;
  main_plans_id: Id | null;
  date_created?: string;
}
export interface Plan {
  plan_id: Id;
  plan_name: string;
  doctor_id?: Id;
  date_created?: string;
  date_edited?: string;
  plan_total?: string;
  plan_total_done?: string;
  plan_discount?: string;
  plan_total_with_discount?: string;
  plan_total_done_with_discount?: string;
  stages_list?: Record<string, string> | null;
}
export interface PlanItem {
  patient_id: Id;
  plan_id: Id;
  stage_id: Id | null;
  plan_item_id: Id;
  name: string;
  status: string;
  zone?: string | null;
  tooth?: number | null;
  amount?: string;
  price?: string;
  discount?: string;
  price_with_discount?: string;
  paid?: string;
  done_by?: string | null;
  marked_done_date?: string | null;
  date_invoiced?: string | null;
}

type Money = string | number;
type Label = { id?: Id; name?: string } | string | null;
export interface Desk { id: Id; currency?: string; name?: string }
export interface Payment {
  payment_id: Id; date: string; amount: Money; type: string;
  subclinics_id?: Id | null; cash_desk_id?: Id | null; cash_desk?: Desk | null;
  currency?: string; created_by?: string;
}
export interface Spending {
  id: Id; date_issued: string; amount: Money; paid: Money; payment_status: string;
  currency?: string; subclinic?: Label; supplier?: Label; created_by?: string;
  spendings_category?: Label; spendings_subcategory?: Label;
  payments?: { cash_desk_id: Id }[] | null;
}
