import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { createHandler } from "../src/handler.js";
import { MockClinicApi } from "../src/mock.js";

const TOKEN = "test-token-".padEnd(40, "x");
const INIT = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } },
});

/** Піднімає сервер на вільному порту й повертає функцію, що дає HTTP-статус запиту. */
async function start(authToken: string) {
  let handle: ReturnType<typeof createHandler>;
  const server = createServer((req, res) => void handle(req, res));
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  handle = createHandler({ api: new MockClinicApi(), mock: true, port, authToken });

  const status = (headers: Record<string, string> = {}, path = "/mcp") =>
    new Promise<number>((resolve, reject) => {
      const req = request(
        {
          host: "127.0.0.1", port, path, method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers },
        },
        (res) => { res.resume(); res.on("end", () => resolve(res.statusCode!)); },
      );
      req.on("error", reject);
      req.end(INIT);
    });
  return { status, close: () => server.close() };
}

test("хмарний режим: без правильного токена доступу немає", async () => {
  const s = await start(TOKEN);
  assert.equal(await s.status(), 401);
  assert.equal(await s.status({ Authorization: "Bearer wrong" }), 401);
  assert.equal(await s.status({ Authorization: TOKEN }), 401);
  assert.equal(await s.status({}, "/other"), 401);
  s.close();
});

test("хмарний режим: з токеном приймає зовнішній Host", async () => {
  const s = await start(TOKEN);
  assert.equal(await s.status({ Authorization: `Bearer ${TOKEN}`, Host: "example.up.railway.app" }), 200);
  s.close();
});

test("локальний режим: чужий Host і Origin відхиляються", async () => {
  const s = await start("");
  assert.equal(await s.status(), 200);
  assert.equal(await s.status({ Host: "evil.example" }), 403);
  assert.equal(await s.status({ Origin: "https://evil.example" }), 403);
  s.close();
});
