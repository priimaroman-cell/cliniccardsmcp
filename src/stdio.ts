import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createApi, mock } from "./config.js";
import { createServer } from "./server.js";

await createServer(createApi(), mock).connect(new StdioServerTransport());
console.error(`cliniccards-mcp (stdio), ${mock ? "МОК-режим" : "робочий API"}`);
