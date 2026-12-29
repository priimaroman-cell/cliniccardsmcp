import { fileURLToPath } from "node:url";
import { HttpClinicApi } from "./api.js";
import { MockClinicApi } from "./mock.js";
import type { ClinicApi } from "./types.js";

// .env лежить у корені проєкту, незалежно від того, звідки запустили процес
try {
  process.loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
} catch {
  // файлу немає: працюємо з оточенням як є
}

const key = process.env.CLINICCARDS_API_KEY?.trim() ?? "";

export const mock = key === "" || key === "mock";
export const port = Number(process.env.PORT || 5000);

/** Секретний токен для доступу з інтернету. Порожньо = сервер лише локальний. */
export const authToken = process.env.MCP_AUTH_TOKEN?.trim() ?? "";
if (authToken && authToken.length < 32) {
  throw new Error("MCP_AUTH_TOKEN занадто короткий: потрібно щонайменше 32 символи (openssl rand -hex 32)");
}

let cache: { at: number; data: ReturnType<ClinicApi["patients"]> } | undefined;

export function createApi(): ClinicApi {
  if (mock) return new MockClinicApi();

  const api = new HttpClinicApi(key);
  const load = api.patients.bind(api);
  // Список пацієнтів великий, тому тримаємо його 5 хвилин
  api.patients = () => {
    if (!cache || Date.now() - cache.at > 5 * 60_000) {
      const entry = { at: Date.now(), data: load() };
      entry.data.catch(() => { if (cache === entry) cache = undefined; });
      cache = entry;
    }
    return cache.data;
  };
  return api;
}
