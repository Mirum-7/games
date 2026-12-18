import { treaty } from "@elysiajs/eden";
import type { app } from "@games/api";

export type EntryTarget = { code?: string; mode: "PLAYER" | "DISPLAY"; seat?: boolean };

const api = () => treaty<typeof app>(location.origin, { parseDate: false }).api.v1;
const timeout = () => ({ fetch: { signal: AbortSignal.timeout(10000) } });

export async function resume(code: string) {
  const { status, data } = await api().rooms({ code }).actions.post({
    commandId: crypto.randomUUID(), action: "room.info", payload: {},
  }, timeout());
  if ([401, 403, 410].includes(status)) return false;
  if (!data || !("mode" in data)) throw new Error("Room info unavailable");
  return data.mode;
}

type Intent = EntryTarget & { name: string; password: string };
type Command = { intent: Intent; commandId: string; action: string; payload: Record<string, string> };

export function entryCommand(intent: Intent, previous?: Command): Command {
  const { code, mode, name, password, seat } = intent;
  if (previous) {
    const last = previous.intent;
    if (last.code === code && last.mode === mode && last.seat === seat &&
        last.name === name && last.password === password) return previous;
  }
  const payload: Record<string, string> = { mode };
  if (!code || (mode === "PLAYER" && !seat)) payload.name = name;
  if (!code && password) payload.password = password;
  return { intent, commandId: crypto.randomUUID(), action: code ? "room.join" : "room.create", payload };
}

export function failure(status: number, creating: boolean, value?: unknown) {
  if (status === 409 && value && typeof value === "object" && "error" in value &&
    value.error && typeof value.error === "object" && "code" in value.error && value.error.code === "room_full") {
    return "Все 12 мест заняты. Попробуйте снова, когда кто-нибудь выйдет из комнаты.";
  }
  if (status === 429) return "Слишком много попыток. Попробуйте через минуту.";
  if (status === 403 && creating) return "Проверьте пароль для создания комнаты.";
  if (status === 403 || status === 410) return "Комната недоступна. Проверьте код или попросите новое приглашение.";
  if (status === 401) return "Нет доступа к сессии. Проверьте, разрешены ли файлы cookie.";
  if (status === 422) return "Проверьте введённые данные.";
  return "Не удалось подключиться. Попробуйте ещё раз.";
}

export async function enter({ intent, commandId, action, payload }: Command) {
  const client = api();
  const { code, seat } = intent;
  if (!seat) {
    const session = await client.sessions.post(undefined, timeout());
    if (!session.data?.ok) return { error: failure(session.status, false) };
  }
  const command = { commandId, action, payload };
  const { data, status, error } = code
    ? await client.rooms({ code }).actions.post(command, timeout())
    : await client.rooms.post(command, timeout());
  if (data && "code" in data && data.code) return { code: data.code };
  return { error: failure(status, !code, error?.value) };
}
