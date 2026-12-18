import type { Room } from "../generated/prisma/client";
import { access, authenticate, db, Denied, lockRoom, type Tx } from "./store";

const grace = 180000;

// Only the single API process owns live connections. Never infer absence before startup.
export class Presence {
  private readonly started: number;
  private readonly connections = new Map<object, string>();
  private readonly lastSeen = new Map<string, number>();

  constructor(readonly now = Date.now) {
    this.started = now();
  }

  seen(roomId: string, sessionId: string) {
    const now = this.now();
    for (const [key, time] of this.lastSeen) {
      if (time > now - grace) break;
      this.lastSeen.delete(key);
    }
    const key = roomId + ":" + sessionId;
    this.lastSeen.delete(key);
    this.lastSeen.set(key, now);
  }

  async connect(client: typeof db, code: string, token: string, socket: { readyState: number }) {
    try {
      return await client.$transaction(async tx => {
        const session = await authenticate(tx, token);
        const room = await lockRoom(tx, code);
        await access(tx, room, session.id);
        if (socket.readyState !== 1) throw new Denied();
        this.connections.set(socket, room.id + ":" + session.id);
        return { roomId: room.id, sessionId: session.id };
      });
    } catch (error) {
      this.disconnect(socket);
      throw error;
    }
  }

  disconnect(socket: object) {
    const key = this.connections.get(socket);
    if (!key) return;
    this.connections.delete(socket);
    this.lastSeen.delete(key);
    this.lastSeen.set(key, this.now());
  }

  async requireOffline(tx: Tx, room: Room) {
    if (!room.hostId) throw new Denied();
    const controllers = await tx.roomDevice.findMany({
      where: { roomId: room.id, memberId: room.hostId },
      include: { session: true },
    });
    const cutoff = this.now() - grace;
    let blocked = Math.max(this.started, room.hostSince.getTime()) > cutoff;
    const connected = new Set(this.connections.values());
    for (const device of controllers) {
      const key = room.id + ":" + device.sessionId;
      const expires = device.session.expiresAt.getTime();
      if (device.revoked || device.session.revoked) {
        for (const [socket, binding] of this.connections) {
          if (binding === key) this.disconnect(socket);
        }
      }
      if (expires > cutoff && (connected.has(key) || (this.lastSeen.get(key) ?? 0) > cutoff)) {
        blocked = true;
      }
    }
    if (blocked) throw new Denied(409);
  }
}
