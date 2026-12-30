import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { addDays, today } from "../dates.js";
import type { Desk, Spending } from "../types.js";
import { date, readOnly, type ToolContext } from "./shared.js";

const common = {
  from: date.optional(), to: date.optional(),
  compare_from: date.optional(), compare_to: date.optional(),
  branch: z.string().min(1).optional().describe("ID філії"),
  currency: z.string().min(1).optional(),
  created_by: z.string().min(1).optional(),
  period: z.enum(["day", "month", "year", "total"]).default("total"),
  sort: z.enum(["date", "largest", "smallest"]).default("date"),
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(0).max(100).default(20).describe("0 = лише аналітика"),
  group_offset: z.number().int().nonnegative().default(0),
};
const pay = z.object({ ...common, method: z.string().optional(), desk: z.string().optional(),
  group_by: z.enum(["none","branch","created_by","method","desk"]).default("none") });
const spend = z.object({ ...common, category: z.string().optional(), subcategory: z.string().optional(),
  supplier: z.string().optional(), status: z.string().optional(),
  group_by: z.enum(["none","branch","created_by","category","subcategory","supplier","status"]).default("none") });
type Query = z.infer<typeof pay> | z.infer<typeof spend>;
const unknown = "UNKNOWN";
const label = (v: Spending["supplier"]) => typeof v === "string" ? v : v?.name || String(v?.id ?? unknown);
const currency = (v?: string) => v?.trim().toUpperCase() || unknown;
function expenseCurrency(e: Spending, desks: Map<string, Desk>) {
  if (e.currency) return currency(e.currency);
  const codes = new Set(e.payments?.map(p => currency(desks.get(String(p.cash_desk_id))?.currency)));
  return codes.size === 1 ? [...codes][0] : unknown;
}

// Use integer hundredths. Never silently round malformed or higher-precision amounts.
function cents(value: unknown) {
  const m = /^(-?)(\d+)(?:\.(\d{1,2})0*)?$/.exec(String(value).trim());
  if (!m) throw new Error("Некоректна сума в API. Підсумок не сформовано.");
  return BigInt(m[1] + m[2] + (m[3] ?? "").padEnd(2, "0"));
}
function money(n: bigint) {
  const digits = (n < 0n ? -n : n).toString().padStart(3, "0");
  return (n < 0n ? "-" : "") + digits.slice(0, -2) + "." + digits.slice(-2);
}
type Row = { id: string; date: string; amount: bigint; paid?: bigint; currency: string;
  branch: string; created_by: string; desk?: string; method?: string;
  category?: string; subcategory?: string; supplier?: string; status?: string };
function totals(rows: Row[], expenses: boolean) {
  if (rows[0]?.currency === unknown) return { count: rows.length, net: null };
  let positive = 0n, negative = 0n, paid = 0n, positiveCount = 0n, largest = 0n;
  for (const row of rows) {
    if (row.amount < 0n) negative += row.amount;
    else if (row.amount > 0n) {
      positive += row.amount;
      positiveCount++;
      if (row.amount > largest) largest = row.amount;
    }
    paid += row.paid ?? 0n;
  }
  const net = positive + negative;
  return { count: rows.length, positive: money(positive), negative: money(negative), net: money(net),
    positive_count: Number(positiveCount), largest_positive: positiveCount ? money(largest) : null,
    average_positive: positiveCount ? money((positive + positiveCount / 2n) / positiveCount) : null,
    ...(expenses ? { paid: money(paid), balance: money(net - paid) } : {}) };
}
function validate(from: string, to: string) {
  if (from > to || from < "1900-01-01" || to > "9998-12-31" || to > addDays(from, 365))
    throw new Error("Період має містити від 1 до 366 днів.");
}
async function report({ api, reply }: ToolContext, q: Query, expenses: boolean) {
  const to = q.to ?? q.from ?? today(), from = q.from ?? to;
  validate(from, to);
  if (!!q.compare_from !== !!q.compare_to) throw new Error("Вкажіть обидві дати порівняння.");
  if (q.compare_from && q.compare_to) validate(q.compare_from, q.compare_to);
  const desks = new Map<string, Desk>();
  let desksUnavailable = false;
  try { for (const d of await api.desks()) desks.set(String(d.id), d); }
  catch { desksUnavailable = true; }
  async function read(start: string, end: string) {
    const result = new Map<string, Row>();
    function save(r: Row) {
      if (!/^\d+$/.test(r.id) || !date.safeParse(r.date).success || r.date < start || r.date > end)
        throw new Error("Перевірте ID та дати у відповіді Cliniccards.");
      for (const key of ["branch","currency","created_by","category","subcategory","supplier","status","method","desk"] as const) {
        const filter = (q as Partial<Record<typeof key,string>>)[key];
        if (filter && r[key]?.toLowerCase() !== filter.toLowerCase()) return;
      }
      result.set(r.id, r);
    }
    async function load(day: string) {
      const until = addDays(day, 30) < end ? addDays(day, 30) : end;
      if (expenses) {
        for (const e of await api.expenses(day, until)) {
          save({ id: String(e.id), date: e.date_issued.slice(0,10), amount: cents(e.amount), paid: cents(e.paid),
            currency: expenseCurrency(e, desks), branch: typeof e.subclinic === "object" ?
              String(e.subclinic?.id ?? e.subclinic?.name ?? unknown) : String(e.subclinic ?? unknown),
            created_by: e.created_by || unknown, category: label(e.spendings_category),
            subcategory: label(e.spendings_subcategory), supplier: label(e.supplier), status: e.payment_status || unknown });
        }
      } else {
        for (const p of await api.payments(day, until)) {
          const desk = p.cash_desk ?? desks.get(String(p.cash_desk_id));
          save({ id: String(p.payment_id), date: p.date.slice(0,10), amount: cents(p.amount),
            currency: currency(p.currency || desk?.currency), branch: String(p.subclinics_id ?? unknown),
            created_by: p.created_by || unknown, method: p.type || unknown, desk: desk?.name || String(p.cash_desk_id ?? unknown) });
        }
      }
    }
    // At most two requests in flight even for a full year.
    for (let day = start; day <= end; day = addDays(day, 62)) {
      const next = addDays(day, 31);
      await Promise.all([load(day), next <= end ? load(next) : undefined]);
    }
    const rows = [...result.values()];
    const byCurrency = new Map<string, Row[]>(), groups = new Map<string, Row[]>();
    const width = { total: 0, day: 10, month: 7, year: 4 }[q.period];
    for (const row of rows) {
      const key = JSON.stringify([row.currency, row.date.slice(0,width), q.group_by === "none" ? "" : row[q.group_by]]);
      if (!byCurrency.has(row.currency)) byCurrency.set(row.currency, []);
      byCurrency.get(row.currency)!.push(row);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    }
    rows.sort((a,b) => {
      if (q.sort !== "date") {
        if (a.currency !== b.currency) return a.currency.localeCompare(b.currency);
        if (a.amount !== b.amount) return (a.amount > b.amount ? 1 : -1) * (q.sort === "largest" ? -1 : 1);
      }
      return b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
    });
    const summary = [...byCurrency].map(([currency, batch]) => ({ currency, ...totals(batch, expenses) }));
    const grouped = width || q.group_by !== "none" ? [...groups.keys()].sort() : [];
    return { from: start, to: end, count: rows.length, summary,
      group_count: grouped.length, next_group_offset: grouped.length > q.group_offset + 100 ? q.group_offset + 100 : null,
      groups: grouped.slice(q.group_offset, q.group_offset + 100).map(key => {
        const [currency, period, value] = JSON.parse(key);
        return { currency, period, value, ...totals(groups.get(key)!, expenses) };
      }),
      next_offset: q.limit && rows.length > q.offset + q.limit ? q.offset + q.limit : null,
      rows: rows.slice(q.offset, q.offset + q.limit).map(({amount, paid, ...rest}) =>
        ({ ...rest, amount: money(amount), paid: paid === undefined ? undefined : money(paid) })) };
  }
  const current = await read(from, to);
  const comparison = q.compare_from && q.compare_to ? await read(q.compare_from, q.compare_to) : undefined;
  const change = comparison && [...new Set([...current.summary, ...comparison.summary].map(s => s.currency))]
    .filter(code => code !== unknown).map(code => {
      const get = (s: typeof current) => cents(s.summary.find(v => v.currency === code)?.net ?? "0");
      const delta = get(current) - get(comparison), base = get(comparison);
      return { currency: code, net_change: money(delta), percent: base > 0n ? Number((100 * Number(delta) / Number(base)).toFixed(2)) : null };
    });
  return reply({ current, comparison, change, group_by: q.group_by, desksUnavailable,
    scope: "Підсумки за всіма отриманими записами після фільтрів. UNKNOWN не підсумовується, бо валюта невідома або змішана. " +
      (expenses ? "Дата оформлення витрати. paid — оплачено за цими документами, не рух коштів за період. Валюта за касою, якщо не вказана. Зарплати залежать від доступу ключа." :
      "Оплати за датою платежу. Від’ємні суми збережено. Це не прибуток.") });
}
export function finance(server: McpServer, ctx: ToolContext) {
  const help = " Дати from/to включно до 366 днів, типово сьогодні. compare_from/compare_to для порівняння. period та group_by для зрізів, limit=0 лише підсумки. Фільтри точні.";
  server.registerTool("list_payments", { title: "Оплати клініки", inputSchema: pay.shape, annotations: readOnly,
    description: "Оплати клініки за філіями, касами, способами оплати та працівниками, які внесли платіж." + help },
    q => report(ctx, q, false));
  server.registerTool("list_expenses", { title: "Витрати клініки", inputSchema: spend.shape, annotations: readOnly,
    description: "Витрати за категоріями, підкатегоріями, філіями, постачальниками і статусом оплати." + help },
    q => report(ctx, q, true));
}
