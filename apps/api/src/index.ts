import { GameError } from "@games/sdk/server";
import { games } from "./games";
import { runDeadlines } from "./matches";
import { Delivery } from "./snapshots";
export type { RoomSnapshot } from "./snapshots";
import { cron } from "@elysiajs/cron";
import { Elysia, t } from "elysia";
import { cleanupRooms, hash, db, Denied, newSession } from "./store";
import { execute } from "./commands";
import { Presence } from "./presence";

const body = t.Object({
  commandId: t.String({ format: "uuid" }),
  action: t.String({ maxLength: 48 }),
  payload: t.Record(t.String(), t.String({ maxLength: 256 }), { maxProperties: 8 }),
});

function tokenOf(value: unknown) {
  if (typeof value !== "string" || !value) throw new Denied(401);
  return value;
}

const errors: Record<number, string> = {
  401: "session_required", 403: "forbidden", 409: "conflict", 410: "expired",
  422: "invalid_input", 429: "too_many_requests", 500: "internal_error",
};

export function createApp(client: typeof db, origin: string | undefined, password?: string, presence = new Presence(), registry = games) {
  const delivery = new Delivery(client, registry);
  const attempts = new Map<string, number>();
  let reset = 0;
  function limit(key: string, maximum: number) {
    const count = (attempts.get(key) ?? 0) + 1;
    if (count > maximum || attempts.size >= 10000) throw new Denied(429);
    attempts.set(key, count);
  }
  return new Elysia({ serve: { maxRequestBodySize: 16384 } })
    .get("/api/health", () => ({ status: "ok" }))
    .onError(({ error, code, set }) => {
      const status = (error instanceof Denied || error instanceof GameError) ? error.status :
        code === "VALIDATION" || code === "PARSE" ? 422 : code === "NOT_FOUND" ? 404 : 500;
      set.status = status;
      return { ok: false, error: {
        code: (error instanceof Denied && error.reason) || errors[status] || "not_found",
        message: "Запрос отклонён", retryable: status >= 429,
      } };
    })
    .onBeforeHandle(({ request, set, server, cookie, path }) => {
      set.headers["cache-control"] = "no-store";
      if (!origin || request.headers.get("origin") !== origin) throw new Denied();
      const now = Date.now();
      if (now >= reset) {
        attempts.clear();
        reset = now + 60000;
      }
      const ip = server?.requestIP(request)?.address ?? "local";
      limit(ip, 3000);
      if (path === "/api/v1/sessions") limit("sessions:" + ip, 120);
      else if (cookie["__Host-session"].value) limit(hash(String(cookie["__Host-session"].value)), 180);
    })
    .post("/api/v1/catalog", () => ({ catalog: registry.catalog }))
    .post("/api/v1/sessions", async ({ cookie }) => {
      const token = await newSession(client, cookie["__Host-session"].value);
      cookie["__Host-session"].set({ value: token, secure: true, httpOnly: true, sameSite: "strict", path: "/" });
      return { ok: true };
    })
    .post("/api/v1/rooms", ({ body, cookie }) =>
      execute(client, null, tokenOf(cookie["__Host-session"].value), body, presence, registry, password), { body })
    .post("/api/v1/rooms/:code/actions", ({ params, body, cookie }) =>
      execute(client, params.code, tokenOf(cookie["__Host-session"].value), body, presence, registry, undefined, code => delivery.publish(code)), { body })
    .decorate("tickGames", () => runDeadlines(client, registry, code => delivery.publish(code)))
    .ws("/api/v1/rooms/:code/presence", {
      async open(ws) {
        try {
          const { cookie, params, request } = ws.data;
          if (!origin || request.headers.get("origin") !== origin) throw new Denied();
          const binding = await presence.connect(client, params.code, tokenOf(cookie["__Host-session"].value), ws.raw);
          if (ws.raw.readyState === 1) delivery.subscribe(ws.raw, params.code, binding.roomId, binding.sessionId);
        } catch (error) {
          ws.close(error instanceof Denied ? 1008 : 1011);
        }
      },
      close(ws) { delivery.remove(ws.raw); presence.disconnect(ws.raw); },
      message(ws) { ws.close(1008); },
    });
}

export const app = createApp(db, process.env.PUBLIC_ORIGIN, process.env.ROOM_CREATION_PASSWORD);

if (import.meta.main) {
  app.use(cron({
    name: "gameDeadlines", pattern: "* * * * * *", protect: true,
    async run() {
      try { await app.decorator.tickGames(); }
      catch { console.error("Game deadline scan failed"); }
    },
  })).use(cron({
    name: "expireRooms", pattern: "0 * * * *", protect: true,
    async run() {
      try { await cleanupRooms(db); }
      catch { console.error("Room cleanup failed"); }
    },
  })).listen(Number(process.env.PORT ?? 3001));
}
