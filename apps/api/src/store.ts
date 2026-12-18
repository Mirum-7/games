import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma, type Room } from "../generated/prisma/client";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { can, type Actor } from "@games/permissions";

export const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
export type Tx = Prisma.TransactionClient;
export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const sign = (key: string, value: string) => createHmac("sha256", key).update(value).digest("hex");

export class Denied extends Error {
  constructor(readonly status: number = 403, readonly reason?: string) { super(); }
}

export async function newSession(client: typeof db, current: unknown) {
  if (typeof current === "string" && current) {
    const session = await client.session.findUnique({ where: { tokenHash: hash(current) } });
    if (session && !session.revoked && session.expiresAt.getTime() > Date.now()) return current;
  }
  const token = randomBytes(32).toString("hex");
  await client.session.create({ data: {
    tokenHash: hash(token), guest: { create: {} },
    expiresAt: new Date(Date.now() + 30 * 86400000),
  } });
  return token;
}

export async function authenticate(tx: Tx, token: string) {
  await tx.$queryRaw`SELECT id FROM "Session" WHERE "tokenHash" = ${hash(token)} FOR SHARE`;
  const session = await tx.session.findUnique({ where: { tokenHash: hash(token) } });
  if (!session || session.revoked || session.expiresAt.getTime() <= Date.now()) throw new Denied(401);
  return session;
}

export async function lockRoom(tx: Tx, code: string) {
  const [room] = await tx.$queryRaw<Room[]>`SELECT * FROM "Room" WHERE code = ${code} FOR UPDATE`;
  if (!room || room.closed) throw new Denied();
  if (room.lastActivityAt.getTime() <= Date.now() - roomLifetime) throw new Denied(410);
  return room;
}

export type RoomActor = Awaited<ReturnType<typeof access>>;

export async function access(tx: Tx, room: Room, sessionId: string) {
  await tx.$queryRaw`SELECT id FROM "Session" WHERE id = ${sessionId} FOR SHARE`;
  await tx.$queryRaw`SELECT "sessionId" FROM "RoomDevice" WHERE "roomId" = ${room.id} AND "sessionId" = ${sessionId} FOR SHARE`;
  const device = await tx.roomDevice.findUnique({
    where: { roomId_sessionId: { roomId: room.id, sessionId } },
    include: { member: true, session: true },
  });
  if (!device || device.member?.departed || device.revoked || device.session.revoked || device.session.expiresAt.getTime() <= Date.now()) {
    throw new Denied();
  }
  const actor: Actor = {
    host: !!device.member && device.member.id === room.hostId,
    seated: !!device.member?.seated, mode: device.mode,
    // Platform commands have no game participation or phase authorization.
    participant: false, eligible: false,
  };
  return { device, allowed: (action: string) => can(actor, action) };
}

export const roomLifetime = 24 * 60 * 60 * 1000;

export function cleanupRooms(client: typeof db, cutoff = new Date(Date.now() - roomLifetime)) {
  // PostgreSQL rechecks this predicate after waiting for a concurrent room writer.
  return client.room.deleteMany({ where: { lastActivityAt: { lte: cutoff } } });
}
