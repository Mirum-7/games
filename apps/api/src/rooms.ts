import { randomInt, timingSafeEqual } from "node:crypto";
import type { Room, Session } from "../generated/prisma/client";
import { type access, Denied, hash, type Tx } from "./store";
import type { Command } from "./pairing";
import type { Presence } from "./presence";

type Payload = Command["payload"];

function nameOf(payload: Payload) {
  const name = payload.name?.trim();
  if (!name || name.length > 40 || name.includes("\0")) throw new Denied(422);
  return name;
}

function modeOf(payload: Payload) {
  const mode = payload.mode;
  if (mode !== "PLAYER" && mode !== "DISPLAY") throw new Denied(422);
  return mode;
}

export function checkPassword(password: string | undefined, supplied?: string) {
  if (password !== undefined && (!password || !supplied ||
    !timingSafeEqual(Buffer.from(hash(password)), Buffer.from(hash(supplied))))) throw new Denied();
}

export async function createRoom(tx: Tx, session: Session, payload: Payload) {
  const mode = modeOf(payload);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
  const hostId = crypto.randomUUID();
  return tx.room.create({ data: {
    code, hostId,
    members: { create: {
      id: hostId, identityId: session.guestId, name: nameOf(payload), seated: mode === "PLAYER", avatar: "face-0",
    } },
    devices: { create: { sessionId: session.id, memberId: hostId, mode } },
  } });
}

export async function join(tx: Tx, room: Room, session: Session, payload: Payload) {
  const mode = modeOf(payload);
  const roomId = room.id;
  const sessionId = session.id;
  const where = { roomId_sessionId: { roomId, sessionId } };
  const existing = await tx.roomDevice.findUnique({ where, include: { member: true } });
  if (existing?.revoked || (existing && existing.mode !== mode)) throw new Denied();
  if (mode === "DISPLAY") {
    if (existing) return false;
    await tx.roomDevice.create({ data: { roomId, sessionId, mode } });
    return true;
  }
  if (existing?.member?.seated) return false;
  if (await tx.roomMember.count({ where: { roomId, seated: true } }) >= 12) {
    throw new Denied(409, "room_full");
  }
  if (existing?.member) {
    await tx.roomMember.update({
      where: { roomId_id: { roomId, id: existing.member.id } },
      data: { seated: true, departed: false },
    });
  } else {
    // Joins hold the room lock. Departed members keep their slot until room deletion.
    const slot = await tx.roomMember.count({ where: { roomId } });
    const member = await tx.roomMember.create({ data: {
      roomId, identityId: session.guestId, name: nameOf(payload), seated: true, avatar: `face-${slot}`,
    } });
    await tx.roomDevice.create({ data: { roomId, sessionId, mode, memberId: member.id } });
  }
  return true;
}

async function transfer(tx: Tx, room: Room, target: string) {
  if (!target || target === room.hostId) throw new Denied(409);
  const successor = await tx.roomMember.findFirst({
    where: { roomId: room.id, id: target, seated: true, departed: false },
  });
  if (!successor) throw new Denied(409);
  await tx.room.update({ where: { id: room.id }, data: {
    hostId: target, hostEpoch: { increment: 1 }, hostSince: new Date(),
  } });
  await tx.pairing.deleteMany({ where: { roomId: room.id } });
}

export async function control(tx: Tx, room: Room, actor: Awaited<ReturnType<typeof access>>,
  command: Command, presence: Presence) {
  const { action, payload } = command;
  const { device, allowed } = actor;
  const memberId = device.memberId;
  if (!memberId) throw new Denied();
  if (payload.hostEpoch !== String(room.hostEpoch)) throw new Denied(409);
  if (action === "host.claim") {
    if (!allowed("claim")) throw new Denied();
    await presence.requireOffline(tx, room);
    await transfer(tx, room, memberId);
  } else if (action === "host.transfer" && allowed("manage")) {
    await transfer(tx, room, payload.target);
  } else if (action === "room.leave") {
    if (device.mode === "DISPLAY" && (device.member?.seated || !allowed("manage"))) throw new Denied();
    const roomId = room.id;
    if (allowed("manage")) {
      if (await tx.roomMember.count({ where: { roomId, seated: true, id: { not: memberId } } })) {
        await transfer(tx, room, payload.target);
      } else {
        await tx.room.update({ where: { id: roomId }, data: { closed: true } });
      }
    }
    await tx.roomMember.update({
      where: { roomId_id: { roomId, id: memberId } }, data: { departed: true, seated: false, ready: false },
    });
  } else throw new Denied();
}
