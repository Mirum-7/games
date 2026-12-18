import { expect, test } from "bun:test";
import { Registry } from "@games/sdk/server";
import { fixture } from "@games/fixture/server";
import { execute } from "./commands";
import { runDeadlines } from "./matches";
import { Presence } from "./presence";
import { db, newSession } from "./store";

const registry = new Registry([fixture]);
const hostEpoch = "0";

async function setup() {
  const presence = new Presence();
  const host = await newSession(db, undefined);
  const guest = await newSession(db, undefined);
  const created = await execute(db, null, host, {
    commandId: crypto.randomUUID(), action: "room.create", payload: { mode: "PLAYER", name: "Host" },
  }, presence, registry);
  if (!("code" in created && created.code && created.memberId)) throw new Error("Missing host");
  const { code, memberId } = created;
  const published: string[] = [];
  function send(token: string, action: string, payload: Record<string, string>, commandId = crypto.randomUUID()) {
    return execute(db, code, token, { commandId, action, payload }, presence, registry, undefined, room => published.push(room));
  }
  async function snapshot(token = host) {
    const result = await send(token, "room.snapshot", {});
    if (!("snapshot" in result)) throw new Error("Missing snapshot");
    return result.snapshot;
  }
  async function present(phase: string) {
    await send(host, "room.present", { lobbyId: (await snapshot()).lobbyId, hostEpoch, phase });
  }
  async function ready() {
    const { lobbyId } = await snapshot();
    for (const token of [host, guest]) await send(token, "room.ready", { lobbyId, ready: "true" });
    return { lobbyId, hostEpoch };
  }
  await send(guest, "room.join", { mode: "PLAYER", name: "Guest" });
  await send(host, "room.configure", { lobbyId: (await snapshot()).lobbyId, hostEpoch, gameId: "fixture", settings: "{}" });
  const start = await ready();
  await send(host, "match.start", start);
  const { match, roomId } = await snapshot();
  if (!match) throw new Error("Missing match");
  const finish = { matchId: match.id, roundId: match.roundId, name: "fixture.finish", input: "{}" };
  published.length = 0;
  return { host, guest, code, roomId, memberId, send, snapshot, ready, published, start, finish, present };
}

test("concurrent retries award once and a delayed start cannot consume the next ready lobby", async () => {
  const { host, memberId, send, snapshot, ready, published, start, finish, code, present } = await setup();
  const commandId = crypto.randomUUID();
  const complete = () => send(host, "match.act", finish, commandId);
  const [a, b] = await Promise.all([complete(), complete()]);
  expect(a).toEqual(b);
  expect(published).toEqual([code]);
  expect((await snapshot()).scores[memberId]).toBe(100);
  await expect(send(host, "match.act", finish)).rejects.toMatchObject({ status: 409 });
  await present("STANDINGS");
  await present("LOBBY");
  const next = await ready();
  await expect(send(host, "room.configure", { ...start, gameId: "fixture", settings: "{}" }))
    .rejects.toMatchObject({ status: 409 });
  await expect(send(host, "match.start", start)).rejects.toMatchObject({ status: 409 });
  await send(host, "match.start", next);
  await expect(send(host, "match.act", finish)).rejects.toMatchObject({ status: 409 });
  const second = await snapshot();
  expect(second.scores[memberId]).toBe(100);
  await send(host, "match.leave", { matchId: second.match!.id });
});

test("a late database failure rolls back the result, score and receipt without publishing", async () => {
  const { host, code, published, send, snapshot, finish } = await setup();
  // Force the revision write after game execution to overflow PostgreSQL's integer column.
  const before = await snapshot();
  await db.room.update({ where: { code }, data: { revision: 2147483647 } });
  const commandId = crypto.randomUUID();
  await expect(send(host, "match.act", finish, commandId)).rejects.toThrow();
  const after = await snapshot();
  expect(after.phase).toBe("LOBBY");
  expect(after.match).toEqual(before.match);
  expect(after.scores).toEqual(before.scores);
  expect(await db.receipt.count({ where: { commandId } })).toBe(0);
  expect(published).toEqual([]);
  await db.room.update({ where: { code }, data: { revision: before.revision } });
  await send(host, "match.act", finish, commandId);
  expect(published).toEqual([code]);
});

test("only participants receive private state and departure applies the module policy", async () => {
  const { host, guest, send, snapshot, finish } = await setup();
  expect((await snapshot(host)).match?.view).toMatchObject({ secret: "private" });
  for (const mode of ["DISPLAY", "PLAYER"]) {
    const token = await newSession(db, undefined);
    await send(token, "room.join", { mode, name: "Late" });
    const view = await snapshot(token);
    expect(view.match?.actions).toEqual([]);
    expect(JSON.stringify(view)).not.toContain("private");
    await expect(send(token, "match.act", finish)).rejects.toMatchObject({ status: 403 });
  }
  await send(guest, "match.leave", { matchId: finish.matchId });
  const departed = await snapshot(guest);
  expect(departed.phase).toBe("LOBBY");
  expect(departed.match?.status).toBe("CANCELLED");
  expect(JSON.stringify(departed)).not.toContain("private");
});

test("a restarted scheduler advances the round once without extending room lifetime", async () => {
  const { host, roomId, send, snapshot, finish, code } = await setup();
  const activity = async () => (await db.room.findUniqueOrThrow({ where: { id: roomId } })).lastActivityAt;
  const before = await activity();
  const delivered: string[] = [];
  const now = Date.now();
  await db.match.update({ where: { id: finish.matchId }, data: { deadline: new Date(now - 1) } });
  await expect(send(host, "match.act", finish)).rejects.toMatchObject({ status: 409 });
  await expect(send(host, "match.leave", { matchId: finish.matchId })).rejects.toMatchObject({ status: 409 });
  const run = () => runDeadlines(db, new Registry([fixture]), room => delivered.push(room), now);
  await Promise.all([run(), run()]);
  expect(delivered.filter(room => room === code)).toEqual([code]);
  expect(await activity()).toEqual(before);
  expect((await snapshot()).match?.roundId).toBe("2");
  await expect(send(host, "match.act", finish)).rejects.toMatchObject({ status: 409 });
});

test("leaving the room transfers control and applies the same match departure policy", async () => {
  const { host, guest, snapshot, send, finish } = await setup();
  const target = (await snapshot(guest)).memberId!;
  await expect(send(host, "room.leave", { hostEpoch, target })).rejects.toMatchObject({ status: 409 });
  await send(host, "room.leave", { hostEpoch, target, matchId: finish.matchId });
  expect(await snapshot(guest)).toMatchObject({ hostId: target, match: { status: "CANCELLED" } });
});

test("HTTP dispatch validates module input and readiness for each player including the host", async () => {
  const { createApp } = await import("./index");
  const { host, guest, code, snapshot, send, finish, present } = await setup();
  const origin = "https://games.test";
  const api = createApp(db, origin, undefined, new Presence(), registry);
  function post(input: string) {
    return api.handle(new Request(origin + "/api/v1/rooms/" + code + "/actions", {
      method: "POST",
      headers: { origin, cookie: "__Host-session=" + host, "content-type": "application/json" },
      body: JSON.stringify({ action: "match.act", commandId: crypto.randomUUID(), payload: { ...finish, input } }),
    }));
  }
  expect((await post('{"secret":"invalid"}')).status).toBe(422);
  expect((await post("{}")).status).toBe(200);
  await present("STANDINGS");
  await present("LOBBY");
  const { lobbyId, ready } = await snapshot();
  expect(ready).toEqual([]);
  await send(guest, "room.ready", { lobbyId, ready: "true" });
  await expect(send(host, "match.start", { lobbyId, hostEpoch })).rejects.toMatchObject({ status: 409 });
});

test("the host presents results once to the whole room, then reopens the same lobby", async () => {
  const { host, guest, send, snapshot, finish, present, memberId } = await setup();
  const display = await newSession(db, undefined);
  const late = await newSession(db, undefined);
  await send(display, "room.join", { mode: "DISPLAY" });
  await send(late, "room.join", { mode: "PLAYER", name: "Late" });
  await expect(present("FINALE")).rejects.toMatchObject({ status: 409 });
  await send(host, "match.act", finish);
  const results = await snapshot();
  const { lobbyId } = results;
  expect(results.phase).toBe("RESULTS");
  expect(results.actions).toContain("room.present");
  expect((await snapshot(guest)).actions).not.toContain("room.present");
  const change = { lobbyId, hostEpoch, phase: "STANDINGS" };
  await expect(send(guest, "room.present", change)).rejects.toMatchObject({ status: 403 });
  await expect(send(host, "room.present", { ...change, hostEpoch: "1" })).rejects.toMatchObject({ status: 409 });
  await expect(present("FINALE")).rejects.toMatchObject({ status: 409 });
  for (const action of ["room.ready", "room.configure", "match.start"]) {
    expect(results.actions).not.toContain(action);
    await expect(send(host, action, { lobbyId, hostEpoch, ready: "true", gameId: "fixture", settings: "{}" }))
      .rejects.toMatchObject({ status: 409 });
  }
  const id = crypto.randomUUID();
  await send(host, "room.present", change, id);
  await send(guest, "room.leave", { hostEpoch });
  const board = await snapshot(display);
  expect(board.phase).toBe("STANDINGS");
  expect(board.players.map(p => p.name)).not.toContain("Guest");
  expect(board.standings).toHaveLength(2);
  expect(board.standings).toContainEqual(expect.objectContaining({ name: "Guest", score: 0 }));
  expect(board.standings).toContainEqual(expect.objectContaining({ id: memberId, score: 100 }));
  await present("FINALE");
  expect((await snapshot(late)).phase).toBe("FINALE");
  await present("LOBBY");
  const lobby = await snapshot();
  expect(lobby.phase).toBe("LOBBY");
  expect(lobby.roomId).toBe(results.roomId);
  expect(lobby.standings).toEqual(results.standings);
  await send(host, "room.ready", { lobbyId: lobby.lobbyId, ready: "true" });
  expect((await snapshot()).ready).toEqual([memberId]);
  const finale = { lobbyId: lobby.lobbyId, hostEpoch, phase: "FINALE" };
  await send(host, "room.present", finale);
  await present("LOBBY");
  expect((await snapshot()).ready).toEqual([]);
  await expect(send(host, "room.present", finale)).rejects.toMatchObject({ status: 409 });
  await send(host, "room.present", change, id);
  expect((await snapshot()).phase).toBe("LOBBY");
  expect((await snapshot()).scores[memberId]).toBe(100);
});
