import { words } from "@games/words/server";
import { isDeepStrictEqual } from "node:util";
import { can } from "@games/permissions";
import { Registry, type Context, type Transition } from "@games/sdk/server";
import type { Data } from "@games/sdk";
import type { Room } from "../generated/prisma/client";
import { type access, type db, Denied, lockRoom, type Tx } from "./store";
import type { Command } from "./pairing";

export const games = new Registry([words]);
type Actor = Awaited<ReturnType<typeof access>>;

function parse(value: string): Data {
  try {
    const data = JSON.parse(value);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch { /* Reject malformed JSON without echoing private input. */ }
  throw new Denied(422);
}

function live(tx: Tx, roomId: string) {
  return tx.match.findFirst({
    where: { roomId, status: "LIVE" },
    include: { players: { orderBy: { memberId: "asc" } } },
  });
}
type Live = NonNullable<Awaited<ReturnType<typeof live>>>;

function context(match: Live, leaving?: string, now = Date.now()): Context {
  return { now, random: Math.random, players: match.players
    .filter(p => !p.leftAt && p.memberId !== leaving).map(p => p.memberId) };
}

function participant({ device }: Actor, match: Live) {
  const active = match.players.some(p => p.memberId === device.memberId && !p.leftAt);
  return can({
    host: false, mode: device.mode, seated: !!device.member?.seated, participant: active, eligible: active,
  }, "private") ? device.memberId! : undefined;
}

function fields(next: Transition, now: number) {
  return {
    status: next.status, state: next.state, roundId: next.roundId,
    deadline: next.status === "LIVE" && next.deadline !== undefined ? new Date(next.deadline) : null,
    endedAt: next.status === "LIVE" ? null : new Date(now),
  };
}

async function save(tx: Tx, match: Live, next: Transition, now: number) {
  const { roomId, id: matchId } = match;
  await tx.match.update({ where: { id: matchId }, data: fields(next, now) });
  if (next.status === "LIVE") return;
  await tx.room.update({ where: { id: roomId }, data: {
    lobbyId: crypto.randomUUID(), phase: next.status === "FINISHED" ? "RESULTS" : "LOBBY",
  } });
  await tx.roomMember.updateMany({ where: { roomId, ready: true }, data: { ready: false } });
  if (next.status === "CANCELLED") return;
  const recipients = new Set(match.players.map(p => p.memberId));
  for (const { memberId, points, place, durationMs } of next.results) {
    if (!recipients.delete(memberId) || !Number.isFinite(points) || points < 0 || points > 100 ||
        (place !== undefined && (!Number.isInteger(place) || place < 1 || place > match.players.length)) ||
        (durationMs !== undefined && (!Number.isSafeInteger(durationMs) || durationMs < 0))) throw new Denied(409);
    await tx.matchPlayer.update({
      where: { matchId_memberId: { matchId, memberId } }, data: { points, place, durationMs },
    });
    await tx.roomMember.update({
      where: { roomId_id: { roomId, id: memberId } }, data: { score: { increment: points } },
    });
  }
}

async function start(tx: Tx, room: Room, registry: Registry) {
  const roomId = room.id;
  const game = registry.get(room.selectedGameId!);
  const roster = await tx.roomMember.findMany({
    where: { roomId, seated: true, departed: false }, orderBy: { id: "asc" },
  });
  if (roster.some(p => !p.ready)) throw new Denied(409);
  const now = Date.now();
  const players = roster.map(p => p.id);
  const settings = game.settings(room.settings);
  const next = game.start({ now, players, random: Math.random }, settings);
  if (next.status !== "LIVE") throw new Denied(409);
  const scores = roster.flatMap(p => p.score === null ? [] : [p.score]);
  const initial = scores.length ? Math.min(...scores) : 0;
  await tx.roomMember.updateMany({
    where: { roomId, id: { in: players }, score: null }, data: { score: initial, initial },
  });
  const { id: matchId } = await tx.match.create({ data: {
    roomId, gameId: game.manifest.id, settings, stateVersion: game.manifest.stateVersion,
    release: game.manifest.release, startedAt: new Date(now), ...fields(next, now),
  } });
  await tx.matchPlayer.createMany({ data: players.map(memberId => ({ roomId, matchId, memberId })) });
}

export async function play(tx: Tx, room: Room, actor: Actor, { action, payload }: Command, registry: Registry) {
  const roomId = room.id;
  const match = await live(tx, roomId);
  const memberId = match ? participant(actor, match) : undefined;
  const leaving = action === "match.leave" || action === "room.leave";
  if (action === "room.leave" && !memberId) return true;
  if (["room.configure", "room.present", "match.start", "match.finish"].includes(action)) {
    if (!actor.allowed("manage")) throw new Denied();
    if (payload.hostEpoch !== String(room.hostEpoch)) throw new Denied(409);
  }
  if (action === "room.present") {
    if (match || payload.lobbyId !== room.lobbyId) throw new Denied(409);
    const { phase } = payload;
    const valid = (room.phase === "RESULTS" && phase === "STANDINGS") ||
      (room.phase === "STANDINGS" && (phase === "LOBBY" || phase === "FINALE")) ||
      (room.phase === "FINALE" && phase === "LOBBY") ||
      (room.phase === "LOBBY" && phase === "FINALE" &&
        await tx.roomMember.findFirst({ where: { roomId, score: { not: null } }, select: { id: true } }));
    if (!valid) throw new Denied(409);
    if (phase === "LOBBY") {
      await tx.roomMember.updateMany({ where: { roomId, ready: true }, data: { ready: false } });
    }
    await tx.room.update({ where: { id: roomId }, data: { phase, lobbyId: crypto.randomUUID() } });
    return true;
  }
  if (room.phase !== "LOBBY") throw new Denied(409);
  if (action === "room.configure") {
    if (match || payload.lobbyId !== room.lobbyId) throw new Denied(409);
    const { gameId } = payload;
    const settings = registry.get(gameId).settings(parse(payload.settings));
    if (gameId === room.selectedGameId && isDeepStrictEqual(settings, room.settings)) return false;
    await tx.room.update({ where: { id: roomId }, data: {
      selectedGameId: gameId, settings, lobbyId: crypto.randomUUID(),
    } });
    await tx.roomMember.updateMany({ where: { roomId, ready: true }, data: { ready: false } });
    return true;
  }
  if (action === "room.ready" || action === "match.start") {
    if (match || !room.selectedGameId || payload.lobbyId !== room.lobbyId) throw new Denied(409);
    if (action === "room.ready") {
      if (!actor.allowed("ready")) throw new Denied();
      if (!["true", "false"].includes(payload.ready)) throw new Denied(422);
      const ready = payload.ready === "true";
      if (actor.device.member!.ready === ready) return false;
      await tx.roomMember.update({ where: { roomId_id: { roomId, id: actor.device.memberId! } }, data: { ready } });
    } else await start(tx, room, registry);
    return true;
  }
  if (!match || payload.matchId !== match.id) throw new Denied(409);
  const loaded = registry.get(match.gameId).load(match.state, match.stateVersion);
  const ctx = context(match, leaving ? memberId : undefined);
  if (match.deadline && match.deadline.getTime() <= ctx.now) throw new Denied(409);
  if ((action === "match.act" || action === "match.finish") && payload.roundId !== match.roundId) {
    throw new Denied(409);
  }
  if (action === "match.finish" && loaded.finish) {
    await save(tx, match, loaded.finish(ctx), ctx.now);
  } else if (memberId && leaving) {
    const next = loaded.leave(ctx, memberId);
    await tx.matchPlayer.update({
      where: { matchId_memberId: { matchId: match.id, memberId } }, data: { leftAt: new Date(ctx.now) },
    });
    await save(tx, match, next, ctx.now);
  } else if (memberId && action === "match.act") {
    const next = loaded.act(ctx, { memberId, name: payload.name, input: parse(payload.input) });
    await save(tx, match, next, ctx.now);
  } else throw new Denied();
  return true;
}

export async function gameView(tx: Tx, room: Room, actor: Actor, registry: Registry, actions: string[]) {
  const roomId = room.id;
  const roster = await tx.roomMember.findMany({
    where: { roomId, OR: [{ seated: true, departed: false }, { score: { not: null } }] },
    orderBy: { id: "asc" },
    select: { id: true, name: true, avatar: true, ready: true, score: true, seated: true, departed: true },
  });
  const members = roster.filter(p => p.seated && !p.departed);
  const base = {
    phase: room.phase,
    standings: roster.flatMap(({ id, name, avatar, score }) => score === null ? [] : [{ id, name, avatar, score }]),
    players: members.map(({ id, name, avatar }) => ({ id, name, avatar })),
    scores: Object.fromEntries(members.flatMap(p => p.score === null ? [] : [[p.id, p.score] as const])),
    ready: members.filter(p => p.ready).map(p => p.id),
    lobbyId: room.lobbyId, selectedGameId: room.selectedGameId, settings: room.settings,
    catalog: registry.catalog,
  };
  const current = await live(tx, roomId);
  if (!current && actor.allowed("manage") && (room.phase !== "LOBBY" || base.standings.length)) {
    actions.push("room.present");
  }
  if (!current && room.phase === "LOBBY") {
    if (actor.allowed("manage") && base.catalog.length) actions.push("room.configure");
    if (room.selectedGameId) {
      if (actor.allowed("ready")) actions.push("room.ready");
      const { min, max } = registry.get(room.selectedGameId).manifest.players;
      if (actor.allowed("manage") && members.length >= min && members.length <= max &&
          members.every(p => p.ready)) actions.push("match.start");
    }
  }
  const match = current ?? await tx.match.findFirst({
    where: { roomId }, orderBy: { endedAt: "desc" },
    include: { players: true },
  });
  if (!match) return { ...base, match: null };
  if (!match.roundId) throw new Denied(409);
  const loaded = registry.get(match.gameId).load(match.state, match.stateVersion);
  const memberId = current ? participant(actor, current) : undefined;
  const projection = loaded.project(memberId);
  if (memberId) actions.push("match.leave");
  if (projection.actions.length) actions.push("match.act");
  if (current && actor.allowed("manage") && loaded.finish) actions.push("match.finish");
  return { ...base, match: {
    id: match.id, gameId: match.gameId, roundId: match.roundId, status: match.status,
    startedAt: match.startedAt.getTime(), deadline: match.deadline?.getTime() ?? null,
    results: match.players.filter(p => p.points !== null).map(({ memberId, points, place, durationMs }) =>
      ({ memberId, points, place, durationMs })),
    ...projection,
  } };
}

export async function runDeadlines(client: typeof db, registry: Registry, publish: (code: string) => void, now = Date.now()) {
  const due = await client.match.findMany({
    where: { status: "LIVE", deadline: { lte: new Date(now) }, room: { closed: false } },
    select: { id: true, roundId: true, deadline: true, room: { select: { code: true } } },
  });
  for (const item of due) {
    const { code } = item.room;
    try {
      const updated = await client.$transaction(async tx => {
        const room = await lockRoom(tx, code);
        const match = await live(tx, room.id);
        if (!match || match.id !== item.id || match.roundId !== item.roundId ||
            match.deadline?.getTime() !== item.deadline?.getTime()) return false;
        const loaded = registry.get(match.gameId).load(match.state, match.stateVersion);
        await save(tx, match, loaded.timeout(context(match, undefined, now)), now);
        await tx.room.update({ where: { id: room.id }, data: { revision: { increment: 1 } } });
        return true;
      });
      if (updated) publish(code);
    } catch (error) {
      if (!(error instanceof Denied && error.status === 410)) console.error("Game deadline failed", item.id);
    }
  }
}
