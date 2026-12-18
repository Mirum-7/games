import { randomInt } from "node:crypto";
import type { Room, Session } from "../generated/prisma/client";
import { access, Denied, hash, sign, type Tx } from "./store";

export type Command = { commandId: string; action: string; payload: Record<string, string> };

export async function pair(tx: Tx, room: Room, session: Session, secret: string,
  { action, commandId, payload }: Command, retryId?: string) {
  const roomId = room.id;
  const where = { roomId };
  const hostEpoch = room.hostEpoch;
  const active = await tx.pairing.findUnique({ where });
  if (action === "pairing.start") {
    const host = await access(tx, room, session.id);
    if (!host.allowed("pair")) throw new Denied();
    const token = sign(secret, "pair:" + commandId);
    if (retryId) {
      if (active?.requestId !== retryId || active.expiresAt.getTime() <= Date.now() ||
        active.hostEpoch !== hostEpoch) throw new Denied(409);
      return { requestId: retryId, token };
    }
    await tx.pairing.deleteMany({ where });
    const { requestId } = await tx.pairing.create({ data: {
      roomId, initiatorId: session.id, tokenHash: hash(token), hostEpoch,
      expiresAt: new Date(Date.now() + 120000),
    } });
    return { requestId, token };
  }
  if (!active || active.hostEpoch !== hostEpoch || active.expiresAt.getTime() <= Date.now()) {
    throw new Denied(409);
  }
  const host = await access(tx, room, active.initiatorId);
  if (!host.allowed("pair")) throw new Denied();
  const { requestId, matchCode, phoneId } = active;
  if (action === "pairing.scan") {
    if (hash(payload.token ?? "") !== active.tokenHash) throw new Denied();
    if (retryId && retryId === requestId && phoneId === session.id) return { requestId, matchCode };
    if (phoneId || retryId || await tx.roomDevice.findUnique({
      where: { roomId_sessionId: { roomId, sessionId: session.id } },
    })) throw new Denied(409);
    const code = randomInt(100000, 1000000).toString();
    await tx.pairing.update({ where, data: { phoneId: session.id, matchCode: code } });
    return { requestId, matchCode: code };
  }
  if (session.id !== active.initiatorId || payload.requestId !== requestId) throw new Denied();
  if (action === "pairing.status") return { requestId, matchCode };
  if (action !== "pairing.confirm" || !phoneId || !matchCode || matchCode !== payload.matchCode) {
    throw new Denied();
  }
  await tx.$queryRaw`SELECT id FROM "Session" WHERE id = ${phoneId} FOR SHARE`;
  const phone = await tx.session.findUniqueOrThrow({ where: { id: phoneId } });
  if (phone.revoked || phone.expiresAt.getTime() <= Date.now() || await tx.roomDevice.findUnique({
    where: { roomId_sessionId: { roomId, sessionId: phoneId } },
  })) throw new Denied(409);
  await tx.roomDevice.create({ data: { roomId, sessionId: phoneId, mode: "PLAYER", memberId: room.hostId } });
  await tx.pairing.delete({ where });
  return { requestId };
}
