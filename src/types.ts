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
  patients(): Promise<Patient[]>;
  staff(): Promise<Staff[]>;
  visits(from: string, to: string): Promise<Visit[]>;
  shifts(from: string, to: string): Promise<Shift[]>;
  reserved(from: string, to: string): Promise<ReservedBlock[]>;
}
