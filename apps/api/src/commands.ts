import type { Registry } from "@games/sdk/server";
import { play } from "./matches";
import { snapshot } from "./snapshots";
import { pair } from "./pairing";
import { access, authenticate, db, Denied, lockRoom, sign } from "./store";
import { checkPassword, control, createRoom, join } from "./rooms";
import type { Presence } from "./presence";

export type Command = { commandId: string; action: string; payload: Record<string, string> };

export function execute(client: typeof db, code: string | null, secret: string, command: Command,
  presence: Presence, registry: Registry, password?: string, publish?: (code: string) => void) {
  const { action, commandId, payload } = command;
  const creating = code === null;
  if (creating !== (action === "room.create")) throw new Denied(422);
  let updated = false;
  return client.$transaction(async tx => {
    const session = await authenticate(tx, secret);
    if (creating) checkPassword(password, payload.password);
    const key = { sessionId: session.id, action, commandId };
    const fingerprint = sign(secret, JSON.stringify([code, Object.keys(payload).sort().map(key => [key, payload[key]])]));
    const receiptWhere = { sessionId_action_commandId: key };
    if (creating) {
      // Serialize retries before a room exists.
      await tx.$queryRaw`SELECT id FROM "Guest" WHERE id = ${session.guestId} FOR UPDATE`;
    }
    const previous = creating ? await tx.receipt.findUnique({
      where: receiptWhere, include: { room: true },
    }) : null;
    const room = creating && !previous ? await createRoom(tx, session, payload)
      : await lockRoom(tx, previous?.room.code ?? code!);
    if (session.expiresAt.getTime() <= Date.now()) throw new Denied(401);
    const receipt = previous ?? await tx.receipt.findUnique({ where: receiptWhere });
    if (receipt && (receipt.fingerprint !== fingerprint || receipt.roomId !== room.id)) throw new Denied(409);
    let revision = receipt?.revision ?? room.revision;
    const ack = { ok: true, commandId, revision };
    let changed = true;
    let result: { requestId?: string; code?: string; memberId?: string | null } = {};
    if (action.startsWith("pairing.")) {
      if (receipt && action === "pairing.confirm") {
        const host = await access(tx, room, session.id);
        if (!host.allowed("pair")) throw new Denied();
        return { ...ack, requestId: receipt.requestId };
      }
      result = await pair(tx, room, session, secret, command, receipt?.requestId ?? undefined);
      if (action !== "pairing.scan") presence.seen(room.id, session.id);
      if (action === "pairing.status") return { ...ack, ...result };
    } else {
      if (action === "room.join" && !receipt) changed = await join(tx, room, session, payload);
      const actor = await access(tx, room, session.id);
      const { device } = actor;
      presence.seen(room.id, session.id);
      if (action === "room.snapshot") return { ...ack, snapshot: await snapshot(tx, room, actor, registry) };
      if (action === "room.info") {
        const players = await tx.roomMember.findMany({
          where: { roomId: room.id, seated: true }, select: { id: true, name: true, avatar: true },
        });
        return { ...ack, players, mode: device.mode, hostId: room.hostId, hostEpoch: String(room.hostEpoch), memberId: device.memberId };
      }
      if (creating || action === "room.join") {
        result = { code: room.code, memberId: device.memberId };
      } else if (!receipt) {
        if (action.startsWith("match.") || ["room.ready", "room.configure", "room.present"].includes(action)) {
          changed = await play(tx, room, actor, command, registry);
        } else {
          if (action === "room.leave") await play(tx, room, actor, command, registry);
          await control(tx, room, actor, command, presence);
        }
      }
    }
    if (!receipt) {
      if (changed) {
        updated = true;
        revision++;
        await tx.room.update({ where: { id: room.id }, data: { revision, lastActivityAt: new Date() } });
      }
      await tx.receipt.create({ data: { ...key, roomId: room.id, fingerprint, revision, requestId: result.requestId } });
    }
    return { ...ack, revision, ...result };
  }).then(result => {
    if (updated && code) publish?.(code);
    return result;
  }).catch(error => {
    if (error.code === "P2002") throw new Denied(409);
    throw error;
  });
}
