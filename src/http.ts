import { createServer as createHttpServer } from "node:http";
import { authToken, createApi, mock, port } from "./config.js";
import { createHandler } from "./handler.js";

const handle = createHandler({ api: createApi(), mock, port, authToken });
// Без токена слухаємо лише цей комп'ютер, з токеном приймаємо запити ззовні
const host = authToken ? "0.0.0.0" : "127.0.0.1";

createHttpServer((req, res) => {
  // Журнал без тіла та заголовків запиту: там можуть бути дані пацієнтів і токен
  res.on("finish", () => console.log(`${new Date().toLocaleTimeString("uk-UA")} ${req.method} ${req.url} → ${res.statusCode}`));
  void handle(req, res);
}).listen(port, host, () => {
  console.log(`MCP: http://${host}:${port}/mcp (${mock ? "МОК-режим" : "робочий API"}, ${authToken ? "доступ за токеном" : "лише локально"})`);
});
