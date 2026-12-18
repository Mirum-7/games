import { pair, type Command } from "./pairing";
import { access, authenticate, db, Denied, lockRoom, sign } from "./store";

export function execute(client: typeof db, code: string, secret: string, command: Command) {
  const { action, commandId, payload } = command;
  return client.$transaction(async tx => {
    const session = await authenticate(tx, secret);
    const room = await lockRoom(tx, code);
    if (session.expiresAt.getTime() <= Date.now()) throw new Denied(401);
    const key = { sessionId: session.id, action, commandId };
    const fingerprint = sign(secret, JSON.stringify([code, Object.entries(payload).sort()]));
    const receipt = await tx.receipt.findUnique({ where: { sessionId_action_commandId: key } });
    if (receipt && receipt.fingerprint !== fingerprint) throw new Denied(409);
    if (receipt && action === "pairing.confirm") {
      const host = await access(tx, room, session.id);
      if (!host.allowed("pair")) throw new Denied();
      return { ok: true, commandId, requestId: receipt.requestId, revision: receipt.revision };
    }
    const result = await pair(tx, room, session, secret, command, receipt?.requestId ?? undefined);
    let revision = receipt?.revision ?? room.revision;
    if (!receipt && action !== "pairing.status") {
      revision++;
      await tx.room.update({ where: { id: room.id }, data: { revision, lastActivityAt: new Date() } });
      await tx.receipt.create({ data: { ...key, roomId: room.id, fingerprint, revision, requestId: result.requestId } });
    }
    return { ok: true, commandId, revision, ...result };
  }).catch(error => {
    if (error.code === "P2002") throw new Denied(409);
    throw error;
  });
}
