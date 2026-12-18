import { treaty } from "@elysiajs/eden";
import type { app } from "@games/api";

export function pairingUrl(origin: string, code: string, token: string) {
  return origin + "/?room=" + encodeURIComponent(code) + "#pair=" + encodeURIComponent(token);
}

type Action = "pairing.start" | "pairing.scan" | "pairing.status" | "pairing.confirm";

export async function pair(code: string, action: Action, payload: Record<string, string>) {
  const api = treaty<typeof app>(location.origin, { parseDate: false }).api.v1;
  const timeout = () => ({ fetch: { signal: AbortSignal.timeout(10000) } });
  if (action === "pairing.scan") {
    const session = await api.sessions.post(undefined, timeout());
    if (!session.data?.ok) throw new Error("Session unavailable");
  }
  const command = { commandId: crypto.randomUUID(), action, payload };
  const post = () => api.rooms({ code }).actions.post(command, timeout());
  let response = await post().catch(() => undefined);
  if (!response || response.status >= 500) response = await post();
  return pairingResponse(action, response.data, payload.requestId);
}

export function pairingResponse(action: Action, data: unknown, expectedId?: string) {
  if (!data || typeof data !== "object" || !("requestId" in data) ||
      typeof data.requestId !== "string" || !data.requestId || (expectedId && expectedId !== data.requestId)) throw new Error("Request unavailable");
  // The command envelope does not expose action-specific fields in its static type.
  const token = "token" in data && typeof data.token === "string" ? data.token : undefined;
  const matchCode = "matchCode" in data && typeof data.matchCode === "string" && /^\d{6}$/.test(data.matchCode) ? data.matchCode : undefined;
  if ((action === "pairing.start" && !token) || (action === "pairing.scan" && !matchCode)) {
    throw new Error("Incomplete pairing response");
  }
  return { requestId: data.requestId, token, matchCode };
}
