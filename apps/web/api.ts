import { treaty } from "@elysiajs/eden";
import type { app } from "@games/api";

export const api = () => treaty<typeof app>(location.origin, { parseDate: false }).api.v1;
export const timeout = () => ({ fetch: { signal: AbortSignal.timeout(10000) } });

export function createCommand(action: string, payload: Record<string, string> = {}) {
  return { commandId: crypto.randomUUID(), action, payload: { ...payload } };
}

export type Command = ReturnType<typeof createCommand>;
