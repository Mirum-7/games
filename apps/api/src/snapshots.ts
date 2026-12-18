import type { Registry } from "@games/sdk/server";
import { gameView } from "./matches";
import type { Room } from "../generated/prisma/client";
import { access, db, Denied, hash, lockRoom, roomLifetime, type RoomActor, type Tx } from "./store";

export async function snapshot(tx: Tx, room: Room, actor: RoomActor, registry: Registry) {
  const { device, allowed } = actor;
  const actions: string[] = [];
  const game = await gameView(tx, room, actor, registry, actions);
  const { players, match } = game;
  if (allowed("manage") && players.some(p => p.id !== device.memberId)) actions.push("host.transfer");
  if (allowed("pair")) actions.push("pairing.start", "pairing.status", "pairing.confirm");
  if (allowed("claim")) actions.push("host.claim");
  if (device.memberId && (device.mode === "PLAYER" || (allowed("manage") && !device.member?.seated))) {
    actions.push("room.leave");
  }
  const serverTime = Date.now();
  if (device.session.expiresAt.getTime() <= serverTime || room.lastActivityAt.getTime() + roomLifetime <= serverTime) {
    throw new Denied(410);
  }
  return {
    type: "state.snapshot" as const, roomId: room.id, revision: room.revision, serverTime,
    viewerId: hash(JSON.stringify([room.id, device.sessionId, device.memberId, device.mode, device.member?.seated, room.hostEpoch, game.lobbyId,
      match?.id, match?.roundId, match?.status, actions.includes("match.leave")])),
    mode: device.mode, memberId: device.mode === "PLAYER" ? device.memberId : null,
    ...game, hostId: room.hostId, hostEpoch: String(room.hostEpoch), actions,
  };
}

export type RoomSnapshot = Awaited<ReturnType<typeof snapshot>>;

type Socket = { readyState: number; send(data: string): number; close(code: number): void };

export class Delivery {
  private readonly subscribers = new Map<Socket, { code: string; refresh(): void; stop(): void }>();

  constructor(private readonly client: typeof db, private readonly registry: Registry) {}

  publish(code: string) {
    for (const sub of this.subscribers.values()) if (sub.code === code) sub.refresh();
  }

  remove(socket: Socket) {
    this.subscribers.get(socket)?.stop();
    this.subscribers.delete(socket);
  }

  subscribe(socket: Socket, code: string, roomId: string, sessionId: string) {
    let timer: ReturnType<typeof setTimeout>;
    let running = false;
    let pending = false;
    let previousHostEpoch: string | undefined;
    // Coalesce invalidations, never enqueue private projections across authorization changes.
    const refresh = async () => {
      if (running) { pending = true; return; }
      running = true;
      clearTimeout(timer);
      try {
        await this.client.$transaction(async tx => {
          const room = await lockRoom(tx, code);
          if (room.id !== roomId) throw new Denied();
          const actor = await access(tx, room, sessionId);
          const view = await snapshot(tx, room, actor, this.registry);
          if (!this.subscribers.has(socket) || socket.readyState !== 1) return;
          // Serialize delivery with room changes and session revocation.
          if (socket.send(JSON.stringify(view)) <= 0) throw new Error("Slow consumer");
          if (previousHostEpoch !== undefined && previousHostEpoch !== view.hostEpoch) {
            socket.send(JSON.stringify({
              type: "event", kind: "host.changed", id: room.id + ":" + view.hostEpoch,
              revision: view.revision, hostId: view.hostId,
            }));
          }
          previousHostEpoch = view.hostEpoch;
          const expiry = Math.min(actor.device.session.expiresAt.getTime(), room.lastActivityAt.getTime() + roomLifetime);
          timer = setTimeout(refresh, Math.min(15000, expiry - Date.now()));
        });
      } catch (error) {
        this.remove(socket);
        socket.close(error instanceof Denied ? 1008 : 1011);
      } finally {
        running = false;
        if (pending && this.subscribers.has(socket)) { pending = false; void refresh(); }
      }
    };
    this.subscribers.set(socket, { code, refresh, stop: () => clearTimeout(timer) });
    void refresh();
  }
}
