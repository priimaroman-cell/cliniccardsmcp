import { finance } from "./finance.js";
import { patientTreatmentPlan } from "./patient-treatment-plan.js";
import { findFreeSlots } from "./find-free-slots.js";
import { findPatient } from "./find-patient.js";
import { listDoctors } from "./list-doctors.js";
import { listVisits } from "./list-visits.js";

/** Новий tool: створіть файл поруч і додайте функцію в цей список. */
export const tools = [findPatient, listVisits, findFreeSlots, listDoctors, patientTreatmentPlan, finance];
