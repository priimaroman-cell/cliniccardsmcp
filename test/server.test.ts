import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { HttpClinicApi } from "../src/api.js";
import { searchPatients } from "../src/domain.js";
import { MockClinicApi } from "../src/mock.js";
import { createServer } from "../src/server.js";

const MONDAY = "2030-01-07";

async function call(name: string, args: Record<string, unknown>) {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1" });
  await createServer(new MockClinicApi(MONDAY), true).connect(a);
  await client.connect(b);
  const result = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] };
  await client.close();
  return result;
}
const data = async (name: string, args: Record<string, unknown>) =>
  JSON.parse((await call(name, args)).content[0].text);

test("пошук: однофамільці, апостроф, телефон", async () => {
  const all = await new MockClinicApi().patients();
  assert.equal(searchPatients(all, "коваленко").length, 2);
  assert.equal(searchPatients(all, "Коваленко Ол")[0].patient_id, "1001");
  assert.equal(searchPatients(all, "Маряненко")[0].patient_id, "1005");
  assert.equal(searchPatients(all, "+38 (000) 000-00-03")[0].patient_id, "1003");
});

test("list_visits повертає імена пацієнтів", async () => {
  const r = await data("list_visits", { from: MONDAY });
  assert.equal(r.total, 2);
  assert.equal(r.visits[0].patient, "Коваленко Олена");
});

test("вільний час враховує візит і резерв", async () => {
  const r = await data("find_free_slots", { date: MONDAY, doctor: "Бондар" });
  assert.deepEqual(r.slots.map((s: any) => `${s.from}-${s.to}`), ["09:00-10:00", "11:00-13:00", "14:00-17:00"]);
});

test("скасований візит тримає кабінет", async () => {
  const r = await data("find_free_slots", { date: "2030-01-08", doctor: "Бондар" });
  assert.deepEqual(r.slots.map((s: any) => `${s.from}-${s.to}`), ["10:00-13:00", "15:00-17:00"]);
});

test("неіснуюча дата відхиляється", async () => {
  assert.equal((await call("find_free_slots", { date: "2030-02-30" })).isError, true);
});

test("HTTP-клієнт шле Token і бачить result: fail", async () => {
  let seen: { url: string; token: string } | undefined;
  const api = new HttpClinicApi("k", (async (url: URL, init: RequestInit) => {
    seen = { url: String(url), token: (init.headers as Record<string, string>).Token };
    return new Response(JSON.stringify({ result: "fail", data: null, error: "bad key" }));
  }) as typeof fetch);
  await assert.rejects(api.visits("2030-01-01", "2030-01-02"), /bad key/);
  assert.deepEqual(seen, { url: "https://cliniccards.com/api/visits?from=2030-01-01&to=2030-01-02", token: "k" });
});

test("пошук за телефоном не падає, якщо телефону немає", () => {
  const p = { patient_id: "1", lastname: "Тест", firstname: "Тест", phone: null, birthday: null };
  assert.deepEqual(searchPatients([p], "0000000"), []);
});

test("усі tools лише читають (змінюючи це, додайте підтвердження та тести)", async () => {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1" });
  await createServer(new MockClinicApi(MONDAY), true).connect(a);
  await client.connect(b);
  const { tools } = await client.listTools();
  await client.close();
  assert.equal(tools.length >= 3, true);
  assert.deepEqual(tools.filter((t) => !t.annotations?.readOnlyHint).map((t) => t.name), []);
});

test("list_doctors повертає лише ID та імена лікарів без адміністратора", async () => {
  const result = await data("list_doctors", {});
  assert.deepEqual(result.doctors, [
    { doctor_id: "11", name: "Бондар Наталія" },
    { doctor_id: "22", name: "Ткаченко Олег" },
  ]);
});

test("план лікування: ID, етапи, фільтрація пацієнта і альтернатив", async () => {
  const args = { patient_id: "1001", to: MONDAY };
  const r = await data("patient_treatment_plan", args);
  assert.equal(r.plans.length, 2);
  assert.equal(r.plans[0].is_main, true);
  assert.equal(r.plans[0].stages["5"], "Терапія");
  assert.deepEqual(r.plans[0].items.map((i: any) => i.tooth), [26]);
  assert.equal((await data("patient_treatment_plan", { ...args, plan_id: "72" })).plans.length, 1);
  assert.equal((await call("patient_treatment_plan", { ...args, plan_id: "99" })).isError, true);
  assert.deepEqual((await data("patient_treatment_plan", { patient_id: "1002" })).plans, []);
  assert.equal((await call("patient_treatment_plan", { ...args, from: "2029-01-01" })).isError, true);
});
