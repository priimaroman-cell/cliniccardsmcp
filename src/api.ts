import type { ClinicApi, Payment, Spending, Desk, PlanOwner, Plan, PlanItem, Patient, ReservedBlock, Shift, Staff, Visit } from "./types.js";

const BASE = "https://cliniccards.com/api";

export class HttpClinicApi implements ClinicApi {
  constructor(private token: string, private fetchFn: typeof fetch = fetch) {}

  private async get<T>(path: string, params: Record<string, string> = {}): Promise<T[]> {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

    const res = await this.fetchFn(url, {
      headers: { Token: this.token, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`Cliniccards: HTTP ${res.status}`);

    // Помилки API приходять у тілі (result: "fail"), а не лише HTTP-статусом
    const body = (await res.json()) as { result: string; data: T[] | null; error: string | null };
    if (body.result !== "success") throw new Error(`Cliniccards: ${body.error ?? "невідома помилка"}`);
    return body.data ?? [];
  }

  payments(from: string, to: string) { return this.get<Payment>("/payments", { from, to }); }
  expenses(from: string, to: string) { return this.get<Spending>("/spendings", { from, to }); }
  desks() { return this.get<Desk>("/cash-desks"); }
  planOwners(id: string) { return this.get<PlanOwner>('/patients/' + encodeURIComponent(id)); }
  plans(from: string, to: string) { return this.get<Plan>("/plans", { from, to }); }
  planItems(from: string, to: string) { return this.get<PlanItem>("/planItems/all", { from, to }); }
  patients() { return this.get<Patient>("/patients"); }
  staff() { return this.get<Staff>("/staff"); }
  visits(from: string, to: string) { return this.get<Visit>("/visits", { from, to }); }
  shifts(from: string, to: string) { return this.get<Shift>("/schedule-shifts", { from, to }); }
  reserved(from: string, to: string) { return this.get<ReservedBlock>("/schedule-spaces", { from, to }); }
}
