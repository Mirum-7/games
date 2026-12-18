import { Presence } from "./presence";
import { expect, test } from "bun:test";
import { Registry } from "@games/sdk/server";
import { fixture } from "@games/fixture/server";
import { words } from "@games/words/server";
import { createApp } from "./index";
import { cleanupRooms, db, hash, roomLifetime } from "./store";

const origin = "https://games.test";

async function device(app: ReturnType<typeof createApp>) {
  function post(path: string, body: object, cookie = "") {
    return app.handle(new Request(origin + "/api/v1/" + path, {
      method: "POST",
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
    }));
  }
  const response = await post("sessions", {});
  expect(response.ok).toBe(true);
  const cookie = response.headers.get("set-cookie")!.split(";")[0];
  return {
    cookie,
    create(mode: string, password?: string, commandId = crypto.randomUUID()) {
      return post("rooms", { commandId, action: "room.create", payload: { mode, name: "Host", password } }, cookie);
    },
    act(code: string, action: string, payload: object) {
      return post("rooms/" + code + "/actions", { commandId: crypto.randomUUID(), action, payload }, cookie);
    },
    join(code: string, name: string, mode = "PLAYER") {
      return this.act(code, "room.join", { mode, name });
    },
  };
}

async function success(response: Response) {
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
  return body;
}

test("both creation modes enforce the optional password while room invitations remain open", async () => {
  const password = "synthetic-room-password";
  const app = createApp(db, origin, password);
  const host = await device(app);
  const guest = await device(app);
  for (const mode of ["PLAYER", "DISPLAY"]) {
    expect((await host.create(mode)).status).toBe(403);
    expect((await host.create(mode, "wrong")).status).toBe(403);
    const commandId = crypto.randomUUID();
    const create = () => host.create(mode, password, commandId);
    const room = await success(await create());
    expect(room.code).toHaveLength(6);
    expect(await success(await create())).toEqual(room);
    expect((await host.create(mode, "wrong", commandId)).ok).toBe(false);
    await success(await guest.join(room.code, "Guest"));
    expect((await success(await host.act(room.code, "room.info", {}))).mode).toBe(mode);
    expect((await success(await guest.act(room.code, "room.info", {}))).mode).toBe("PLAYER");
    const stored = await db.room.findUniqueOrThrow({ where: { code: room.code } });
    expect(await db.roomMember.count({ where: { roomId: stored.id, seated: true } }))
      .toBe(mode === "PLAYER" ? 2 : 1);
  }
  const forged = await app.handle(new Request(origin + "/api/v1/rooms", {
    method: "POST",
    headers: { origin, cookie: "__Host-session=fake", "content-type": "application/json" },
    body: JSON.stringify({ commandId: crypto.randomUUID(), action: "room.create", payload: { mode: "PLAYER" } }),
  }));
  expect(forged.status).toBe(401);
  const open = await device(createApp(db, origin));
  await success(await open.create("PLAYER"));
});

test("waiting players compete for one seat while displays and reconnects bypass the limit", async () => {
  const app = createApp(db, origin);
  const display = await device(app);
  const { code } = await success(await display.create("DISPLAY"));
  const phone = await device(app);
  const { requestId, token } = await success(await display.act(code, "pairing.start", {}));
  const { matchCode } = await success(await phone.act(code, "pairing.scan", { token }));
  await success(await display.act(code, "pairing.confirm", { requestId, matchCode }));

  const { id: roomId } = await db.room.findUniqueOrThrow({ where: { code } });
  const players = await Promise.all(Array.from({ length: 13 }, () => device(app)));
  const roster: string[] = [];
  for (const [index, player] of players.slice(0, 11).entries()) {
    const { memberId } = await success(await player.join(code, "Guest " + index));
    roster.push(memberId);
  }
  const match = await db.match.create({ data: {
    roomId, gameId: "fixture", settings: {}, state: {}, stateVersion: 1,
  } });
  await db.matchPlayer.createMany({
    data: roster.map(memberId => ({ memberId, roomId, matchId: match.id })),
  });

  const results = await Promise.all([players[11].join(code, "Alice"), players[12].join(code, "Bob")]);
  expect(results.map(response => response.status).sort()).toEqual([200, 409]);
  expect((await phone.join(code, "Host")).status).toBe(409);
  expect((await success(await players[0].join(code, "Guest 0"))).memberId).toBe(roster[0]);
  await success(await (await device(app)).join(code, "Screen", "DISPLAY"));
  const seats = await db.roomMember.findMany({ where: { roomId, seated: true } });
  expect(seats).toHaveLength(12);
  expect(new Set(seats.map(member => member.avatar)).size).toBe(12);
  expect(await db.matchPlayer.count({ where: { matchId: match.id } })).toBe(11);
});

test("host transfer cancels pairing and a former host display cannot remove its player", async () => {
  const app = createApp(db, origin);
  const display = await device(app);
  const { code, memberId } = await success(await display.create("DISPLAY"));
  const phone = await device(app);
  const next = await device(app);
  const target = (await success(await next.join(code, "Next"))).memberId;
  async function scan() {
    const { requestId, token } = await success(await display.act(code, "pairing.start", {}));
    const { matchCode } = await success(await phone.act(code, "pairing.scan", { token }));
    return { requestId, matchCode };
  }
  await success(await display.act(code, "pairing.confirm", await scan()));
  expect((await success(await phone.join(code, "Host"))).memberId).toBe(memberId);
  const { players } = await success(await phone.act(code, "room.info", {}));
  const initialAvatar = players.find((player: { id: string }) => player.id === memberId).avatar;
  expect((await display.act(code, "room.leave", { hostEpoch: "0", target })).status).toBe(403);
  const pending = await success(await display.act(code, "pairing.start", {}));
  const other = await device(app);
  const { matchCode } = await success(await other.act(code, "pairing.scan", { token: pending.token }));
  await success(await phone.act(code, "host.transfer", { hostEpoch: "0", target }));
  expect((await display.act(code, "pairing.confirm", { requestId: pending.requestId, matchCode })).ok).toBeFalse();
  expect((await display.act(code, "room.leave", { hostEpoch: "1" })).status).toBe(403);
  expect((await next.act(code, "room.leave", { hostEpoch: "1" })).status).toBe(409);
  await success(await next.act(code, "room.leave", { hostEpoch: "1", target: memberId }));
  const info = await success(await phone.act(code, "room.info", {}));
  expect(info.hostId).toBe(memberId);
  expect(info.players).toHaveLength(1);
  expect(info.players[0].avatar).toBe(initialAvatar);
  await success(await phone.act(code, "room.leave", { hostEpoch: "2" }));
  expect((await next.join(code, "Next")).ok).toBeFalse();
});

test("last host disconnect starts a fresh grace period and exactly one claim wins", async () => {
  let now = Date.now();
  let closed: (() => void) | undefined;
  class ObservedPresence extends Presence {
    override disconnect(socket: object) {
      super.disconnect(socket);
      closed?.();
    }
  }
  const presence = new ObservedPresence(() => now);
  const app = createApp(db, origin, undefined, presence);
  const host = await device(app);
  const { code } = await success(await host.create("DISPLAY"));
  const phone = await device(app);
  const { requestId, token } = await success(await host.act(code, "pairing.start", {}));
  const { matchCode } = await success(await phone.act(code, "pairing.scan", { token }));
  await success(await host.act(code, "pairing.confirm", { requestId, matchCode }));
  const players = [await device(app), await device(app)];
  const ids = await Promise.all(players.map(async player => (await success(await player.join(code, "Guest"))).memberId));
  const claim = (player: typeof host) => player.act(code, "host.claim", { hostEpoch: "0" });
  app.listen({ hostname: "127.0.0.1", port: 0 });
  const sockets: WebSocket[] = [];
  async function connect(device: typeof host) {
    const Socket = WebSocket as unknown as new (url: string, options: Bun.WebSocketOptions) => WebSocket;
    const socket = new Socket(`ws://127.0.0.1:${app.server!.port}/api/v1/rooms/${code}/presence`, {
      headers: { origin, cookie: device.cookie },
    });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.onmessage = () => resolve();
      socket.onclose = () => reject(new Error("Presence connection rejected"));
      socket.onerror = () => reject(new Error("Presence connection failed"));
    });
    return async () => {
      await new Promise<void>(resolve => {
        closed = resolve;
        socket.close();
      });
    };
  }
  try {
    const closeDisplay = await connect(host);
    const closePhone = await connect(phone);
    await closeDisplay();
    now += 181000;
    expect((await claim(players[0])).status).toBe(409);
    await closePhone();
    now += 179999;
    expect((await claim(players[0])).status).toBe(409);
    const reconnect = await connect(host);
    await reconnect();
    now += 1;
    expect((await claim(players[0])).status).toBe(409);
    now += 179999;
    const responses = await Promise.all(players.map(claim));
    expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
    const winner = ids[responses.findIndex(r => r.ok)];
    expect((await success(await host.act(code, "room.info", {}))).hostId).toBe(winner);
    expect((await host.act(code, "pairing.start", {})).status).toBe(403);
    const restarted = createApp(db, origin, undefined, new Presence(() => now));
    const claimant = await device(restarted);
    await success(await claimant.join(code, "Late"));
    expect((await claimant.act(code, "host.claim", { hostEpoch: "1" })).status).toBe(409);
  } finally {
    for (const socket of sockets) socket.close();
    await app.stop(true);
  }
});

test("revoking both connected controllers gives them one shared grace period", async () => {
  let now = Date.now();
  const presence = new Presence(() => now);
  const app = createApp(db, origin, undefined, presence);
  const host = await device(app);
  const { code, memberId } = await success(await host.create("DISPLAY"));
  const phone = await device(app);
  const { requestId, token } = await success(await host.act(code, "pairing.start", {}));
  const { matchCode } = await success(await phone.act(code, "pairing.scan", { token }));
  await success(await host.act(code, "pairing.confirm", { requestId, matchCode }));
  await presence.connect(db, code, phone.cookie.split("=")[1], { readyState: 1 });
  const guest = await device(app);
  await success(await guest.join(code, "Guest"));
  await presence.connect(db, code, host.cookie.split("=")[1], { readyState: 1 });
  now += 181000;
  await db.roomDevice.updateMany({ where: { memberId }, data: { revoked: true } });
  const claim = () => guest.act(code, "host.claim", { hostEpoch: "0" });
  expect((await claim()).status).toBe(409);
  now += 180000;
  await success(await claim());
});

test("only changes extend room lifetime and cleanup preserves active rooms and sessions", async () => {
  const app = createApp(db, origin);
  const host = await device(app);
  const guest = await device(app);
  const { code } = await success(await host.create("PLAYER"));
  const where = { code };
  const lastActivityAt = new Date(Date.now() - 23 * 3600000);
  const room = await db.room.update({ where, data: { lastActivityAt } });
  await success(await host.act(code, "room.info", {}));
  await success(await host.join(code, "Host"));
  expect((await guest.act(code, "room.info", {})).status).toBe(403);
  const presence = new Presence();
  const socket = { readyState: 1 };
  await presence.connect(db, code, host.cookie.split("=")[1], socket);
  presence.disconnect(socket);
  expect((await db.room.findUniqueOrThrow({ where })).lastActivityAt).toEqual(lastActivityAt);
  await success(await guest.join(code, "Guest"));
  await cleanupRooms(db, lastActivityAt);
  expect((await db.room.findUniqueOrThrow({ where })).lastActivityAt > lastActivityAt).toBe(true);
  await db.room.update({ where, data: { lastActivityAt: new Date(Date.now() - roomLifetime) } });
  expect((await host.act(code, "room.info", {})).status).toBe(410);
  expect((await guest.join(code, "Guest")).status).toBe(410);
  await expect(presence.connect(db, code, host.cookie.split("=")[1], socket)).rejects.toMatchObject({ status: 410 });
  await cleanupRooms(db);
  expect(await db.room.findUnique({ where })).toBeNull();
  expect(await db.roomDevice.count({ where: { roomId: room.id } })).toBe(0);
  expect((await cleanupRooms(db)).count).toBe(0);
  await success(await host.create("PLAYER"));
});

test("live snapshots isolate viewers, expire sessions and recover the authorized revision", async () => {
  const app = createApp(db, origin);
  const host = await device(app);
  const player = await device(app);
  const display = await device(app);
  const { code } = await success(await host.create("PLAYER"));
  const { memberId } = await success(await player.join(code, "Guest"));
  await success(await display.join(code, "Screen", "DISPLAY"));
  app.listen({ hostname: "127.0.0.1", port: 0 });
  const sockets: WebSocket[] = [];
  function watch(device: typeof host) {
    const Socket = WebSocket as unknown as new (url: string, options: Bun.WebSocketOptions) => WebSocket;
    const socket = new Socket(`ws://127.0.0.1:${app.server!.port}/api/v1/rooms/${code}/presence`, {
      headers: { origin, cookie: device.cookie },
    });
    sockets.push(socket);
    const frames: unknown[] = [];
    const closed = new Promise<number>(resolve => { socket.onclose = e => resolve(e.code); });
    socket.onmessage = event => frames.push(JSON.parse(event.data));
    async function waitFor(count: number) {
      while (frames.length < count && socket.readyState < 2) await Bun.sleep(5);
      expect(frames).toHaveLength(count);
    }
    return { frames, closed, waitFor };
  }
  try {
    const owner = watch(host);
    const guest = watch(player);
    const screen = watch(display);
    await Promise.all([owner, guest, screen].map(view => view.waitFor(1)));
    expect(owner.frames[0]).toMatchObject({ actions: ["room.configure", "host.transfer", "room.leave"] });
    expect(guest.frames[0]).toMatchObject({ memberId, mode: "PLAYER" });
    expect(screen.frames[0]).toMatchObject({ actions: [], mode: "DISPLAY", memberId: null });
    await db.session.update({
      where: { tokenHash: hash(display.cookie.split("=")[1]) }, data: { expiresAt: new Date(0) },
    });
    const ack = await success(await host.act(code, "host.transfer", { hostEpoch: "0", target: memberId }));
    expect(await screen.closed).toBe(1008);
    expect(screen.frames).toHaveLength(1);
    await guest.waitFor(3);
    expect(guest.frames[1]).toMatchObject({ hostId: memberId, revision: ack.revision, actions: ["room.configure", "host.transfer", "room.leave"] });
    expect(guest.frames[2]).toMatchObject({ type: "event", kind: "host.changed", revision: ack.revision });
    const fresh = watch(player);
    await fresh.waitFor(1);
    const { snapshot } = await success(await player.act(code, "room.snapshot", {}));
    expect(fresh.frames[0]).toMatchObject({ viewerId: snapshot.viewerId, revision: ack.revision });
    await success(await host.act(code, "room.leave", { hostEpoch: "1" }));
    expect(await owner.closed).toBe(1008);
    expect((await host.act(code, "room.snapshot", {})).status).toBe(403);
  } finally {
    for (const socket of sockets) socket.close();
    await app.stop(true);
  }
});

test("switching games clears readiness while changing settings preserves it and invalidates stale starts", async () => {
  const api = createApp(db, origin, undefined, new Presence(), new Registry([fixture, words]));
  const host = await device(api);
  const { code } = await success(await host.create("PLAYER"));
  const guests = [await device(api), await device(api)];
  await success(await guests[0].join(code, "Ada"));
  await success(await guests[1].join(code, "Bo"));
  const snapshot = async () => (await success(await host.act(code, "room.snapshot", {}))).snapshot;
  const hostEpoch = "0";
  async function configure(gameId: string, settings: object) {
    await success(await host.act(code, "room.configure", {
      lobbyId: (await snapshot()).lobbyId, hostEpoch, gameId, settings: JSON.stringify(settings),
    }));
    return snapshot();
  }
  const first = await configure("fixture", {});
  await success(await host.act(code, "room.ready", { lobbyId: first.lobbyId, ready: "true" }));
  const { lobbyId, ready } = await configure("words", { hiddenRecipients: false });
  expect(ready).toEqual([]);
  for (const phone of [host, ...guests]) {
    await success(await phone.act(code, "room.ready", { lobbyId, ready: "true" }));
  }
  const updated = await configure("words", { hiddenRecipients: true });
  expect(updated.ready).toHaveLength(3);
  expect(updated.actions).toContain("match.start");
  expect((await host.act(code, "match.start", { lobbyId, hostEpoch })).status).toBe(409);
  await success(await host.act(code, "match.start", { lobbyId: updated.lobbyId, hostEpoch }));
  const { match } = await snapshot();
  expect(match.view.assignment).toBeDefined();
  expect(match.view.assignment).not.toHaveProperty("recipient");
  await success(await guests[0].act(code, "match.leave", { matchId: match.id }));
  expect((await snapshot()).ready).toEqual([]);
});

test("Words rejects late input after a departure and keeps replacement words private", async () => {
  const api = createApp(db, origin);
  const host = await device(api);
  const { code } = await success(await host.create("PLAYER"));
  const guests = await Promise.all(["Ada", "Bo", "Cy"].map(async name => {
    const phone = await device(api);
    const { memberId } = await success(await phone.join(code, name));
    return { phone, memberId };
  }));
  const screen = await device(api);
  await success(await screen.join(code, "", "DISPLAY"));
  const snapshot = async (phone = host) => (await success(await phone.act(code, "room.snapshot", {}))).snapshot;
  const hostEpoch = "0";
  await success(await host.act(code, "room.configure", {
    lobbyId: (await snapshot()).lobbyId, hostEpoch, gameId: "words", settings: '{"hiddenRecipients":false}',
  }));
  const { lobbyId } = await snapshot();
  for (const phone of [host, ...guests.map(g => g.phone)]) {
    await success(await phone.act(code, "room.ready", { lobbyId, ready: "true" }));
  }
  await success(await host.act(code, "match.start", { lobbyId, hostEpoch }));
  const { match } = await snapshot();
  const { recipient, version } = match.view.assignment;
  const submit = (phone: typeof host, version: string, word: string) => phone.act(code, "match.act", {
    matchId: match.id, roundId: match.roundId, name: "words.submit", input: JSON.stringify({ version, word }),
  });
  const departed = guests.find(g => g.memberId === recipient)!.phone;
  await success(await departed.act(code, "match.leave", { matchId: match.id }));
  expect((await submit(host, version, "obsolete")).status).toBe(409);
  const replacement = (await snapshot()).match.view.assignment;
  expect(replacement.recipient).not.toBe(recipient);
  await success(await submit(host, replacement.version, "replacement-secret"));
  for (const { phone } of guests) {
    if (phone !== departed) await success(await submit(phone, (await snapshot(phone)).match.view.assignment.version, "other-secret"));
  }
  const target = guests.find(g => g.memberId === replacement.recipient)!.phone;
  expect(JSON.stringify(await snapshot(target))).not.toContain("replacement-secret");
  expect(JSON.stringify(await snapshot())).toContain("replacement-secret");
  for (const viewer of [departed, screen]) expect(JSON.stringify(await snapshot(viewer))).not.toContain("-secret");
  await success(await host.act(code, "match.finish", {
    matchId: match.id, roundId: (await snapshot()).match.roundId, hostEpoch,
  }));
  const result = await snapshot(screen);
  expect(result.match.results).toHaveLength(3);
  expect(JSON.stringify(result.match.view)).toContain("replacement-secret");
  expect(JSON.stringify(result.match.view)).not.toContain("obsolete");
});
