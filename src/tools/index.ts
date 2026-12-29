import { checkDeploy } from "./check-deploy.js";
import { findFreeSlots } from "./find-free-slots.js";
import { findPatient } from "./find-patient.js";
import { listVisits } from "./list-visits.js";

/** Новий tool: створіть файл поруч і додайте функцію в цей список. */
export const tools = [findPatient, listVisits, findFreeSlots, checkDeploy];
