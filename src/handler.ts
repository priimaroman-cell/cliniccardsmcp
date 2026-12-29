import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";
import type { ClinicApi } from "./types.js";

export interface HandlerOptions {
  api: ClinicApi;
  mock: boolean;
  port: number;
  /** Заданий: хмарний режим, доступ лише з цим токеном. Порожній: локальний режим. */
  authToken: string;
}

const sha256 = (s: string) => createHash("sha256").update(s).digest();

export function createHandler({ api, mock, port, authToken }: HandlerOptions) {
  const localHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  // Порівнюємо хеші: однакова довжина і сталий час
  const expected = sha256(`Bearer ${authToken}`);

  return async (req: IncomingMessage, res: ServerResponse) => {
    if (authToken) {
      if (!timingSafeEqual(sha256(req.headers.authorization ?? ""), expected)) {
        res.writeHead(401).end();
        return;
      }
    } else if (!localHosts.has(req.headers.host ?? "") || req.headers.origin) {
      // Захист від запитів із браузера (DNS rebinding): тільки локальний Host і без Origin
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
  };
}
