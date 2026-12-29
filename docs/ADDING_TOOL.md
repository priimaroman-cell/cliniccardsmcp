# Як додати новий tool

Приклад: tool `list_doctors`, що показує лікарів клініки. Усі команди виконуються в папці проєкту.

## 1. Візьміть свіжий код

```bash
git pull
```

## 2. Створіть файл tool

Новий файл `src/tools/list-doctors.ts`:

```ts
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readOnly, type ToolContext } from "./shared.js";

export function listDoctors(server: McpServer, { api, reply }: ToolContext) {
  server.registerTool(
    "list_doctors",
    {
      title: "Лікарі клініки",
      description: "Список лікарів клініки з їхніми ID.",
      inputSchema: {},
      annotations: readOnly,
    },
    async () => {
      const staff = await api.staff();
      return reply({
        doctors: staff
          .filter((s) => s.role === "DOCTOR")
          .map((s) => ({ doctor_id: s.doctor_id, name: `${s.lastname} ${s.firstname}` })),
      });
    },
  );
}
```

| Поле | Навіщо |
|---|---|
| `"list_doctors"` | ім'я tool: латиницею, через `_`, унікальне |
| `description` | за ним Claude вирішує, коли викликати tool. Пишіть конкретно |
| `inputSchema` | параметри (бібліотека `zod`), приклад у `find-patient.ts`. Порожньо: без параметрів |
| `annotations: readOnly` | позначка «лише читає» |

## 3. Зареєструйте його

У `src/tools/index.ts` додайте імпорт і функцію в список:

```ts
import { listDoctors } from "./list-doctors.js";

export const tools = [findPatient, listVisits, findFreeSlots, listDoctors];
```

В імпорті пишеться `.js`, хоча файл `.ts`. Так і має бути.

### Якщо потрібні нові дані з Cliniccards

| Файл | Що додати |
|---|---|
| `src/types.ts` | тип відповіді та метод в інтерфейсі `ClinicApi` |
| `src/api.ts` | запит до Cliniccards |
| `src/mock.ts` | вигадані дані для тестів |
| `src/check.ts` | перевірку полів живого API |

## 4. Напишіть тест

У кінець `test/server.test.ts`:

```ts
test("list_doctors повертає лікарів", async () => {
  const r = await data("list_doctors", {});
  assert.equal(r.doctors.length, 2);
});
```

```bash
npm test
```

У кінці має бути `fail 0`.

**Tool, що змінює дані**, тест не пропустить, і це навмисно. Спершу продумайте підтвердження та права доступу.

## 5. Відправте в GitHub

```bash
git status
```

Переконайтеся, що серед файлів немає `.env` чи `cloud.env`.

```bash
git add src test
```

```bash
git commit -m "Add list_doctors tool"
```

```bash
git push
```

Далі дочекайтеся:

1. GitHub → **Actions**: зелена галочка.
2. Railway → **Deployments**: **Success**.

Якщо CI червоний, Railway не деплоїть. Відкрийте його лог, виправте й повторіть крок 5.

## 6. Оновіть список інструментів

### ChatGPT

1. Після успішного деплою відкрийте **Plugins → Cliniccards → Refresh**.
2. Перевірте наявність нового інструмента у списку. В новому чаті попросіть викликати його за назвою.
3. Перевірте назву викликаного інструмента й відповідь на тестових даних.
   Зафіксуйте, чи вистачило Refresh без перепідключення. Якщо інструмента немає,
   звірте коміт у Railway, стан тунелю та реєстрацію в src/tools/index.ts.
4. Після видалення пробного інструмента повторіть Refresh і перевірте, що він зник.

### Claude

Claude запам'ятовує список tools і сам його не оновлює.

1. Відкрийте конектор **Cliniccards** у Claude.
2. **⋯** → **Disconnect**.
3. **Connect**. Якщо запитає токен, візьміть його з Railway → **Variables** → `MCP_AUTH_TOKEN`.
4. Відкрийте конектор, натисніть **Show details**: новий tool має бути в списку.
5. Почніть **новий** чат і спробуйте його.

## Прибрати tool

Видаліть файл, його рядки в `index.ts` і тест. Далі кроки 5 і 6.
