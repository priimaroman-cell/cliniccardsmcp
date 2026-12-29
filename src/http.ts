import { createServer as createHttpServer } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createApi, mock, port } from "./config.js";
import { createServer } from "./server.js";

const api = createApi();
const localHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);

createHttpServer(async (req, res) => {
  // Журнал без тіла запиту: там можуть бути дані пацієнтів
  res.on("finish", () => console.log(`${new Date().toLocaleTimeString("uk-UA")} ${req.method} ${req.url} → ${res.statusCode}`));
  // Захист від запитів із браузера (DNS rebinding): тільки локальний Host і без Origin
  if (!localHosts.has(req.headers.host ?? "") || req.headers.origin) {
    res.writeHead(403).end();
    return;
  }
  if (req.url !== "/mcp") {
    res.writeHead(404).end();
    return;
  }
  if (req.method !== "POST") {
    res.writeHead(405, { Allow: "POST" }).end();
    return;
  }
  try {
    // Без сесій: новий сервер на кожен запит
    const server = createServer(api, mock);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => { void transport.close(); void server.close(); });
    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500).end();
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`MCP: http://127.0.0.1:${port}/mcp (${mock ? "МОК-режим" : "робочий API"})`);
});
